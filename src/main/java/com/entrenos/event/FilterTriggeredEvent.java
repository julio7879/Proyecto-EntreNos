package com.entrenos.event;

import com.entrenos.dto.ModerationDtos;

import java.time.Instant;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

/**
 * El filtro de lenguaje (ModerationStrategy) marcó un texto (RF-09/RF-10).
 * Por privacidad NO se guarda el texto original ni el sugerido: solo la decisión y el motor.
 */
public record FilterTriggeredEvent(
        UUID authorId,
        UUID forumId,
        String decision,
        String engineUsed,
        boolean suggestionAccepted,
        Instant occurredAt
) implements AuditEvent {

    private static final String DEFAULT_DECISION = "NEEDS_REWRITE";

    public FilterTriggeredEvent {
        if (occurredAt == null) occurredAt = Instant.now();
    }

    public FilterTriggeredEvent(UUID authorId, UUID forumId, String decision, String engineUsed, boolean suggestionAccepted) {
        this(authorId, forumId, decision, engineUsed, suggestionAccepted, null);
    }

    /** Atajo usado por ModerationOrchestratorService: (usuario, motor que detectó). */
    public FilterTriggeredEvent(UUID authorId, ModerationDtos.Engine engine) {
        this(authorId, null, DEFAULT_DECISION, engine != null ? String.valueOf(engine) : null, false, null);
    }

    @Override public UUID actorId() { return authorId; }
    @Override public AuditEventType eventType() { return AuditEventType.FILTER_TRIGGERED; }
    @Override public String targetEntity() { return "FORUM"; }
    @Override public String targetId() { return forumId != null ? forumId.toString() : null; }

    @Override public Map<String, Object> metadata() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("decision", decision);
        m.put("engineUsed", engineUsed);
        m.put("suggestionAccepted", suggestionAccepted);
        return Collections.unmodifiableMap(m);
    }
}