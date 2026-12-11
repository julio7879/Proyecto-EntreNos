package com.entrenos.facade;

import com.entrenos.dto.ModerationDtos.Decision;
import com.entrenos.dto.ModerationDtos.ModerationResult;
import com.entrenos.dto.PostDtos.*;
import com.entrenos.event.PostHiddenEvent;
import com.entrenos.exception.ApiException;
import com.entrenos.exception.ContentRejectedException;
import com.entrenos.model.*;
import com.entrenos.repository.PostRepository;
import com.entrenos.repository.ReactionRepository;
import com.entrenos.repository.ReactionRepository.ReactionCount;
import com.entrenos.repository.ReportRepository;
import com.entrenos.service.ForumService;
import com.entrenos.service.ModerationOrchestratorService;
import com.entrenos.service.TextSanitizer;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * Facade (CU-01, RF-08, RF-12, RF-14): expone operaciones simples sobre publicaciones y encapsula
 * validación de permisos, sanitización, filtro preventivo, persistencia y emisión de eventos de auditoría.
 */
@Component
public class PublicationFacade {

    public static final String HIDDEN_PLACEHOLDER = "Contenido ocultado por moderación";

    private static final int MIN_CONTENT = 5;
    private static final int MAX_CONTENT = 2000;
    private static final int MIN_REASON = 3;
    private static final int MAX_REASON = 255;

    private final ForumService forumService;
    private final ModerationOrchestratorService moderation;
    private final TextSanitizer sanitizer;
    private final PostRepository posts;
    private final ReactionRepository reactions;
    private final ReportRepository reports;
    private final ApplicationEventPublisher events;

    public PublicationFacade(ForumService forumService,
                             ModerationOrchestratorService moderation,
                             TextSanitizer sanitizer,
                             PostRepository posts,
                             ReactionRepository reactions,
                             ReportRepository reports,
                             ApplicationEventPublisher events) {
        this.forumService = forumService;
        this.moderation = moderation;
        this.sanitizer = sanitizer;
        this.posts = posts;
        this.reactions = reactions;
        this.reports = reports;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public List<PostResponse> listPosts(UUID forumId) {
        forumService.requireForum(forumId);
        List<Post> thread = posts.findThread(forumId);
        Map<UUID, Map<ReactionType, Long>> counts = countReactions(thread.stream().map(Post::getId).toList());
        return thread.stream()
                .map(p -> toDto(p, counts.getOrDefault(p.getId(), emptyCounts())))
                .toList();
    }

    /**
     * Sin {@code @Transactional} a propósito: la consulta al filtro (Gemini, hasta 3 s) no debe
     * retener una conexión de BD abierta. El guardado usa la transacción del repositorio.
     */
    public PostResponse publishPost(UUID authorId, UUID forumId, CreatePostRequest request) {
        if (request == null) {
            throw ApiException.badRequest("INVALID_PAYLOAD", "La solicitud no puede estar vacía.");
        }
        User author = forumService.requireUser(authorId);
        Forum forum = forumService.requireActiveForum(forumId);
        Post parent = resolveParent(request.parentPostId(), forum);
        String content = sanitizer.sanitize(request.content(), "content", MIN_CONTENT, MAX_CONTENT);

        ModerationResult verdict = moderation.analyze(content, author.getId());
        if (verdict.decision() != Decision.SAFE) {
            throw new ContentRejectedException(verdict);
        }

        Post post = new Post();
        post.setForum(forum);
        post.setAuthor(author);
        post.setParentPost(parent);
        post.setContent(content);
        post.setWasAiRewritten(Boolean.TRUE.equals(request.wasAiRewritten()));
        return toDto(posts.save(post), emptyCounts());
    }

    @Transactional
    public ReactionResponse toggleReaction(UUID userId, UUID postId, ReactionRequest request) {
        User user = forumService.requireUser(userId);
        Post post = requireVisiblePost(postId);
        ReactionType type = parseReaction(request);

        Optional<Reaction> existing = reactions.findByPostIdAndUserIdAndReactionType(postId, userId, type);
        boolean active = existing.isEmpty();
        if (active) {
            Reaction reaction = new Reaction();
            reaction.setPost(post);
            reaction.setUser(user);
            reaction.setReactionType(type);
            reactions.save(reaction);
        } else {
            reactions.delete(existing.get());
        }
        reactions.flush();
        return new ReactionResponse(active, countReactions(List.of(postId)).getOrDefault(postId, emptyCounts()));
    }

    @Transactional
    public ReportResponse reportPost(UUID reporterId, UUID postId, ReportRequest request) {
        User reporter = forumService.requireUser(reporterId);
        Post post = requireVisiblePost(postId);
        String reason = sanitizer.sanitize(request == null ? null : request.reason(), "reason", MIN_REASON, MAX_REASON);
        if (reports.existsByPostIdAndReporterIdAndStatus(postId, reporterId, ReportStatus.OPEN)) {
            throw ApiException.conflict("ALREADY_REPORTED", "Ya reportaste esta publicación; está pendiente de revisión.");
        }

        Report report = new Report();
        report.setPost(post);
        report.setReporter(reporter);
        report.setReason(reason);
        report = reports.save(report);
        return new ReportResponse(report.getId().toString(), postId.toString(), report.getStatus().name(),
                report.getCreatedAt().toString());
    }

    @Transactional
    public HidePostResponse hidePost(UUID actorId, UUID postId, HidePostRequest request) {
        User actor = forumService.requireUser(actorId);
        Post post = requirePost(postId);
        Forum forum = post.getForum();
        if (!forumService.canModerate(actor, forum)) {
            throw ApiException.forbidden("FORBIDDEN_MODERATION",
                    "Solo los moderadores de este foro, su creador o un administrador pueden ocultar publicaciones.");
        }
        if (post.getStatus() == PostStatus.HIDDEN) {
            throw ApiException.conflict("ALREADY_HIDDEN", "La publicación ya está oculta.");
        }
        String reason = sanitizer.sanitize(request == null ? null : request.reason(), "reason", MIN_REASON, MAX_REASON);

        post.setStatus(PostStatus.HIDDEN);
        post.setHiddenReason(reason);
        posts.save(post);

        List<Report> open = reports.findByPostIdAndStatus(postId, ReportStatus.OPEN);
        open.forEach(r -> {
            r.setStatus(ReportStatus.RESOLVED);
            r.setResolvedBy(actor.getId());
        });
        reports.saveAll(open);

        events.publishEvent(new PostHiddenEvent(actor.getId(), post.getId(), forum.getId(), reason, open.size()));
        return new HidePostResponse(post.getId().toString(), post.getStatus().name(), reason);
    }

    private Post resolveParent(UUID parentPostId, Forum forum) {
        if (parentPostId == null) {
            return null;
        }
        Post parent = requirePost(parentPostId);
        if (!parent.getForum().getId().equals(forum.getId())) {
            throw ApiException.badRequest("INVALID_PARENT", "La publicación a la que respondes pertenece a otro foro.");
        }
        return parent;
    }

    private Post requirePost(UUID postId) {
        return posts.findById(postId)
                .orElseThrow(() -> ApiException.notFound("POST_NOT_FOUND", "La publicación no existe."));
    }

    private Post requireVisiblePost(UUID postId) {
        Post post = requirePost(postId);
        if (post.getStatus() == PostStatus.HIDDEN) {
            throw ApiException.conflict("POST_HIDDEN", "La publicación fue ocultada por moderación.");
        }
        return post;
    }

    private static ReactionType parseReaction(ReactionRequest request) {
        try {
            return ReactionType.valueOf(request.reactionType());
        } catch (NullPointerException | IllegalArgumentException e) {
            throw ApiException.badRequest("INVALID_REACTION",
                    "Reacción no válida. Usa ME_IDENTIFICO, TE_APOYO o GRACIAS_POR_COMPARTIR.");
        }
    }

    private Map<UUID, Map<ReactionType, Long>> countReactions(List<UUID> postIds) {
        Map<UUID, Map<ReactionType, Long>> result = new HashMap<>();
        if (postIds.isEmpty()) {
            return result;
        }
        for (ReactionCount c : reactions.countByPostIds(postIds)) {
            result.computeIfAbsent(c.getPostId(), id -> emptyCounts()).put(c.getReactionType(), c.getTotal());
        }
        return result;
    }

    private static Map<ReactionType, Long> emptyCounts() {
        Map<ReactionType, Long> counts = new EnumMap<>(ReactionType.class);
        for (ReactionType type : ReactionType.values()) {
            counts.put(type, 0L);
        }
        return counts;
    }

    private static PostResponse toDto(Post p, Map<ReactionType, Long> counts) {
        boolean hidden = p.getStatus() == PostStatus.HIDDEN;
        User author = p.getAuthor();
        return new PostResponse(
                p.getId().toString(),
                p.getForum().getId().toString(),
                p.getParentPost() != null ? p.getParentPost().getId().toString() : null,
                hidden ? HIDDEN_PLACEHOLDER : p.getContent(),
                p.getStatus().name(),
                author.getId().toString(),
                author.getAlias(),
                author.getRole().name(),
                p.isWasAiRewritten(),
                p.getCreatedAt().toString(),
                counts
        );
    }
}
