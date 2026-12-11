package com.entrenos.service;

import com.entrenos.dto.ForumDtos.AssignModeratorRequest;
import com.entrenos.dto.ForumDtos.CreateForumRequest;
import com.entrenos.dto.ForumDtos.ForumResponse;
import com.entrenos.dto.ForumDtos.ModeratorResponse;
import com.entrenos.event.ModeratorAssignedEvent;
import com.entrenos.exception.ApiException;
import com.entrenos.model.*;
import com.entrenos.repository.*;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * Reglas de negocio de foros: creación con jerarquía de alcance (RF-07),
 * listado priorizando verificados y moderación local delegada (RF-13).
 */
@Service
public class ForumService {

    private static final String ACTIVE = "ACTIVE";

    private final ForumRepository forums;
    private final CategoryRepository categories;
    private final UserRepository users;
    private final PsychologistProfileRepository psychologists;
    private final ForumModeratorRepository moderators;
    private final TextSanitizer sanitizer;
    private final ApplicationEventPublisher events;

    public ForumService(ForumRepository forums,
                        CategoryRepository categories,
                        UserRepository users,
                        PsychologistProfileRepository psychologists,
                        ForumModeratorRepository moderators,
                        TextSanitizer sanitizer,
                        ApplicationEventPublisher events) {
        this.forums = forums;
        this.categories = categories;
        this.users = users;
        this.psychologists = psychologists;
        this.moderators = moderators;
        this.sanitizer = sanitizer;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public List<ForumResponse> listForums(UUID categoryId, String search) {
        String pattern = null;
        if (search != null && !search.isBlank()) {
            String cleaned = search.strip().toLowerCase(Locale.ROOT).replaceAll("[%_\\\\]", "");
            pattern = cleaned.isEmpty() ? null : "%" + cleaned + "%";
        }
        return forums.searchActive(categoryId, pattern).stream().map(ForumService::toDto).toList();
    }

    @Transactional
    public ForumResponse createForum(UUID creatorId, CreateForumRequest request) {
        User creator = requireUser(creatorId);
        if (creator.getRole() == Role.ADMIN) {
            throw ApiException.forbidden("FORBIDDEN_ROLE", "Solo usuarios anónimos y psicólogos pueden crear foros.");
        }
        if (request == null || request.categoryId() == null) {
            throw ApiException.badRequest("CATEGORY_REQUIRED", "Debes seleccionar una categoría.");
        }
        Category category = categories.findById(request.categoryId())
                .orElseThrow(() -> ApiException.badRequest("CATEGORY_NOT_FOUND", "Categoría no encontrada."));

        boolean eligible = isVerifiedPsychologist(creator);
        if (Boolean.TRUE.equals(request.verified()) && !eligible) {
            throw ApiException.forbidden("FORBIDDEN_ROLE",
                    "Solo los psicólogos verificados pueden crear foros verificados.");
        }

        Forum forum = new Forum();
        forum.setCategory(category);
        forum.setCreator(creator);
        forum.setTitle(sanitizer.sanitize(request.title(), "title", 3, 140));
        forum.setDescription(sanitizer.sanitizeOptional(request.description(), "description", 500));
        forum.setVerifiedForum(eligible && !Boolean.FALSE.equals(request.verified()));
        forum.setStatus(ACTIVE);
        return toDto(forums.save(forum));
    }

    @Transactional
    public ModeratorResponse assignModerator(UUID actorId, UUID forumId, AssignModeratorRequest request) {
        User actor = requireUser(actorId);
        Forum forum = requireForum(forumId);
        if (actor.getRole() != Role.ADMIN && !isCreator(actor, forum)) {
            throw ApiException.forbidden("FORBIDDEN_MODERATION",
                    "Solo el creador del foro o un administrador pueden asignar moderadores.");
        }
        if (request == null || request.targetAlias() == null || request.targetAlias().isBlank()) {
            throw ApiException.badRequest("TARGET_REQUIRED", "Debes indicar el alias del usuario a designar.");
        }
        User target = users.findByAlias(request.targetAlias().strip())
                .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "No existe un usuario con ese alias."));
        if (target.getRole() != Role.ANONYMOUS) {
            throw ApiException.badRequest("INVALID_MODERATOR",
                    "Solo usuarios anónimos pueden ser designados como moderadores locales.");
        }
        if (isCreator(target, forum)) {
            throw ApiException.badRequest("INVALID_MODERATOR", "El creador del foro ya tiene permisos de moderación.");
        }
        if (moderators.existsByForumIdAndUserId(forum.getId(), target.getId())) {
            throw ApiException.conflict("ALREADY_MODERATOR", "El usuario ya es moderador de este foro.");
        }

        ForumModerator assignment = moderators.save(new ForumModerator(forum.getId(), target.getId(), actor.getId()));
        events.publishEvent(new ModeratorAssignedEvent(actor.getId(), forum.getId(), target.getId()));
        return new ModeratorResponse(forum.getId().toString(), target.getId().toString(), target.getAlias(),
                assignment.getAssignedAt().toString());
    }

    /** Moderador local del foro, su creador o un ADMIN (RF-14, HU-08 escenario 3). */
    @Transactional(readOnly = true)
    public boolean canModerate(User user, Forum forum) {
        return user.getRole() == Role.ADMIN
                || isCreator(user, forum)
                || moderators.existsByForumIdAndUserId(forum.getId(), user.getId());
    }

    @Transactional(readOnly = true)
    public User requireUser(UUID userId) {
        return users.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Sesión inválida."));
    }

    @Transactional(readOnly = true)
    public Forum requireForum(UUID forumId) {
        return forums.findById(forumId)
                .orElseThrow(() -> ApiException.notFound("FORUM_NOT_FOUND", "El foro no existe."));
    }

    @Transactional(readOnly = true)
    public Forum requireActiveForum(UUID forumId) {
        Forum forum = requireForum(forumId);
        if (!ACTIVE.equals(forum.getStatus())) {
            throw ApiException.conflict("FORUM_NOT_ACTIVE", "El foro no admite nuevas publicaciones.");
        }
        return forum;
    }

    private boolean isVerifiedPsychologist(User user) {
        return user.getRole() == Role.PSYCHOLOGIST
                && psychologists.findById(user.getId())
                .map(p -> p.getVerificationStatus() == VerificationStatus.VERIFIED)
                .orElse(false);
    }

    private static boolean isCreator(User user, Forum forum) {
        return forum.getCreator().getId().equals(user.getId());
    }

    private static ForumResponse toDto(Forum f) {
        return new ForumResponse(
                f.getId().toString(),
                f.getTitle(),
                f.getDescription(),
                f.isVerifiedForum(),
                f.getCategory().getId().toString(),
                f.getCategory().getName(),
                f.getCreator().getAlias(),
                f.getCreatedAt().toString()
        );
    }
}
