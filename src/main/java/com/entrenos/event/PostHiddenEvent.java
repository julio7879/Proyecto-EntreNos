package com.entrenos.event;

import java.time.Instant;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/** Un moderador, el creador del foro o un ADMIN ocultó una publicación (RF-14). */
public record PostHiddenEvent(
        UUID moderatorId,
        UUID postId,
        UUID forumId,
        String reason,
        Instant occurredAt
) implements AuditEvent {

    public PostHiddenEvent {
        Objects.requireNonNull(moderatorId, "moderatorId es obligatorio");
        Objects.requireNonNull(postId, "postId es obligatorio");
        Objects.requireNonNull(forumId, "forumId es obligatorio");
        if (occurredAt == null) occurredAt = Instant.now();
    }

    public PostHiddenEvent(UUID moderatorId, UUID postId, UUID forumId, String reason) {
        this(moderatorId, postId, forumId, reason, null);
    }

    @Override public UUID actorId() { return moderatorId; }
    @Override public AuditEventType eventType() { return AuditEventType.POST_HIDDEN; }
    @Override public String targetEntity() { return "POST"; }
    @Override public String targetId() { return postId.toString(); }
    @Override public Map<String, Object> metadata() { return Map.of("forumId", forumId.toString()); }
}