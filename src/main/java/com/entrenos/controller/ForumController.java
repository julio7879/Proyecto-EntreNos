package com.entrenos.controller;

import com.entrenos.model.*;
import com.entrenos.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1")
public class ForumController {

    private final ForumRepository forumRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final ReactionRepository reactionRepository;

    public ForumController(ForumRepository forumRepository,
                           CategoryRepository categoryRepository,
                           UserRepository userRepository,
                           PostRepository postRepository,
                           ReactionRepository reactionRepository) {
        this.forumRepository = forumRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.postRepository = postRepository;
        this.reactionRepository = reactionRepository;
    }

    @GetMapping("/forums")
    public List<Map<String, Object>> listForums(@RequestParam(required = false) UUID categoryId) {
        List<Forum> forums = categoryId != null
                ? forumRepository.findByCategoryIdOrderByVerified(categoryId)
                : forumRepository.findAllByOrderByIsVerifiedForumDescCreatedAtDesc();

        return forums.stream().map(this::toForumDto).collect(Collectors.toList());
    }

    @PostMapping("/forums")
    public Map<String, Object> createForum(@RequestBody Map<String, String> body, Authentication auth) {
        UUID userId = UUID.fromString(auth.getName());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));

        Category category = categoryRepository.findById(UUID.fromString(body.get("categoryId")))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Categoría no encontrada"));

        Forum forum = new Forum();
        forum.setCategory(category);
        forum.setCreator(user);
        forum.setTitle(body.get("title"));
        forum.setDescription(body.getOrDefault("description", ""));
        forum.setVerifiedForum(user.getRole() == Role.PSYCHOLOGIST); // simplificado: si es psicólogo se marca verificado
        forum = forumRepository.save(forum);

        return toForumDto(forum);
    }

    @GetMapping("/forums/{forumId}/posts")
    public List<Map<String, Object>> listPosts(@PathVariable UUID forumId) {
        return postRepository.findByForumIdAndStatusOrderByCreatedAtAsc(forumId, PostStatus.VISIBLE)
                .stream()
                .map(p -> {
                    Map<String, Object> dto = new LinkedHashMap<>();
                    dto.put("id", p.getId().toString());
                    dto.put("content", p.getContent());
                    dto.put("authorAlias", p.getAuthor().getAlias());
                    dto.put("authorRole", p.getAuthor().getRole().name());
                    dto.put("wasAiRewritten", p.isWasAiRewritten());
                    dto.put("createdAt", p.getCreatedAt().toString());
                    dto.put("reactions", Map.of(
                            "ME_IDENTIFICO", reactionRepository.countByPostIdAndReactionType(p.getId(), ReactionType.ME_IDENTIFICO),
                            "TE_APOYO", reactionRepository.countByPostIdAndReactionType(p.getId(), ReactionType.TE_APOYO),
                            "GRACIAS_POR_COMPARTIR", reactionRepository.countByPostIdAndReactionType(p.getId(), ReactionType.GRACIAS_POR_COMPARTIR)
                    ));
                    return dto;
                })
                .collect(Collectors.toList());
    }

    @PostMapping("/forums/{forumId}/posts")
    public Map<String, Object> createPost(@PathVariable UUID forumId,
                                          @RequestBody Map<String, Object> body,
                                          Authentication auth) {
        UUID userId = UUID.fromString(auth.getName());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        Forum forum = forumRepository.findById(forumId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        String content = (String) body.get("content");
        if (content == null || content.trim().length() < 5 || content.length() > 2000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El contenido debe tener entre 5 y 2000 caracteres.");
        }

        Post post = new Post();
        post.setForum(forum);
        post.setAuthor(user);
        post.setContent(content.trim());
        post.setWasAiRewritten(Boolean.TRUE.equals(body.get("wasAiRewritten")));
        post = postRepository.save(post);

        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", post.getId().toString());
        dto.put("content", post.getContent());
        dto.put("authorAlias", user.getAlias());
        dto.put("createdAt", post.getCreatedAt().toString());
        return dto;
    }

    @PostMapping("/posts/{postId}/reactions")
    public Map<String, Object> toggleReaction(@PathVariable UUID postId,
                                              @RequestBody Map<String, String> body,
                                              Authentication auth) {
        UUID userId = UUID.fromString(auth.getName());
        User user = userRepository.findById(userId).orElseThrow();
        Post post = postRepository.findById(postId).orElseThrow();

        ReactionType type = ReactionType.valueOf(body.get("reactionType"));
        var existing = reactionRepository.findByPostIdAndUserIdAndReactionType(postId, userId, type);

        boolean active;
        if (existing.isPresent()) {
            reactionRepository.delete(existing.get());
            active = false;
        } else {
            Reaction r = new Reaction();
            r.setPost(post);
            r.setUser(user);
            r.setReactionType(type);
            reactionRepository.save(r);
            active = true;
        }

        return Map.of(
                "active", active,
                "counts", Map.of(
                        "ME_IDENTIFICO", reactionRepository.countByPostIdAndReactionType(postId, ReactionType.ME_IDENTIFICO),
                        "TE_APOYO", reactionRepository.countByPostIdAndReactionType(postId, ReactionType.TE_APOYO),
                        "GRACIAS_POR_COMPARTIR", reactionRepository.countByPostIdAndReactionType(postId, ReactionType.GRACIAS_POR_COMPARTIR)
                )
        );
    }

    private Map<String, Object> toForumDto(Forum f) {
        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", f.getId().toString());
        dto.put("title", f.getTitle());
        dto.put("description", f.getDescription());
        dto.put("isVerifiedForum", f.isVerifiedForum());
        dto.put("categoryId", f.getCategory().getId().toString());
        dto.put("categoryName", f.getCategory().getName());
        dto.put("creatorAlias", f.getCreator().getAlias());
        dto.put("createdAt", f.getCreatedAt().toString());
        return dto;
    }
}
