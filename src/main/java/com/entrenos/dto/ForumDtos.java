package com.entrenos.dto;

import java.util.UUID;

public class ForumDtos {

    /**
     * {@code verified} es opcional: si viene en {@code true} y el creador no es PSYCHOLOGIST + VERIFIED
     * se responde 403; si viene en {@code false} se crea un foro comunitario aunque el creador esté verificado.
     */
    public record CreateForumRequest(UUID categoryId, String title, String description, Boolean verified) {}

    public record ForumResponse(
            String id,
            String title,
            String description,
            boolean isVerifiedForum,
            String categoryId,
            String categoryName,
            String creatorAlias,
            String createdAt
    ) {}

    public record AssignModeratorRequest(String targetAlias) {}

    public record ModeratorResponse(String forumId, String userId, String alias, String assignedAt) {}
}
