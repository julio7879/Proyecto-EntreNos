package com.entrenos.event;

import java.time.Instant;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/** El creador del foro o un ADMIN asignó un moderador local (RF-13). */
public record ModeratorAssignedEvent(
        UUID assignedBy,
        UUID forumId,
        UUID moderatorUserId,
        Instant occurredAt
) implements AuditEvent {

    public ModeratorAssignedEvent {
        Objects.requireNonNull(assignedBy, "assignedBy es obligatorio");
        Objects.requireNonNull(forumId, "forumId es obligatorio");
        Objects.requireNonNull(moderatorUserId, "moderatorUserId es obligatorio");
        if (occurredAt == null) occurredAt = Instant.now();
    }

    public ModeratorAssignedEvent(UUID assignedBy, UUID forumId, UUID moderatorUserId) {
        this(assignedBy, forumId, moderatorUserId, null);
    }

    @Override public UUID actorId() { return assignedBy; }
    @Override public AuditEventType eventType() { return AuditEventType.MODERATOR_ASSIGNED; }
    @Override public String targetEntity() { return "FORUM"; }
    @Override public String targetId() { return forumId.toString(); }
    @Override public Map<String, Object> metadata() { return Map.of("moderatorUserId", moderatorUserId.toString()); }
}