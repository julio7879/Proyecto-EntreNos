package com.entrenos.event;

import com.entrenos.dto.ModerationDtos;

import java.time.Instant;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/**
 * Se mostró al usuario una alerta de crisis con líneas de ayuda (CRISIS_ALERT_SHOWN).
 * source indica el origen: "MODERATION" (filtro de lenguaje) o "DIAGNOSTIC" (cuestionario).
 */
public record CrisisAlertEvent(
        UUID userId,
        String source,
        String engineUsed,
        String targetEntity,
        String targetId,
        Instant occurredAt
) implements AuditEvent {

    public static final String SOURCE_MODERATION = "MODERATION";
    public static final String SOURCE_DIAGNOSTIC = "DIAGNOSTIC";

    public CrisisAlertEvent {
        Objects.requireNonNull(source, "source es obligatorio");
        if (occurredAt == null) occurredAt = Instant.now();
    }

    /** Usado por DiagnosticService. */
    public CrisisAlertEvent(UUID userId, String source, String targetEntity, String targetId) {
        this(userId, source, null, targetEntity, targetId, null);
    }

    /** Atajo usado por ModerationOrchestratorService: (usuario, motor que detectó la crisis). */
    public CrisisAlertEvent(UUID userId, ModerationDtos.Engine engine) {
        this(userId, SOURCE_MODERATION, engine != null ? String.valueOf(engine) : null, null, null, null);
    }

    @Override public UUID actorId() { return userId; }
    @Override public AuditEventType eventType() { return AuditEventType.CRISIS_ALERT_SHOWN; }

    @Override public Map<String, Object> metadata() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("source", source);
        if (engineUsed != null) m.put("engineUsed", engineUsed);
        return Collections.unmodifiableMap(m);
    }
}