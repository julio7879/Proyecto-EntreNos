package com.entrenos.dto;

import com.entrenos.model.ReactionType;

import java.util.Map;
import java.util.UUID;

public class PostDtos {

    public record CreatePostRequest(String content, UUID parentPostId, Boolean wasAiRewritten) {}

    /** Sin PII (RNF-02): solo id y alias del autor. Si está oculto, el contenido se reemplaza. */
    public record PostResponse(
            String id,
            String forumId,
            String parentPostId,
            String content,
            String status,
            String authorId,
            String authorAlias,
            String authorRole,
            boolean wasAiRewritten,
            String createdAt,
            Map<ReactionType, Long> reactions
    ) {}

    public record ReactionRequest(String reactionType) {}

    public record ReactionResponse(boolean active, Map<ReactionType, Long> counts) {}

    public record ReportRequest(String reason) {}

    public record ReportResponse(String id, String postId, String status, String createdAt) {}

    public record HidePostRequest(String reason) {}

    public record HidePostResponse(String id, String status, String hiddenReason) {}
}
