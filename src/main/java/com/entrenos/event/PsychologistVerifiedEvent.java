package com.entrenos.event;

import com.entrenos.model.VerificationStatus;

import java.time.Instant;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/** Un ADMIN aprobó (VERIFIED) o rechazó (REJECTED) la licencia de un psicólogo (RF-04). */
public record PsychologistVerifiedEvent(
        UUID adminId,
        UUID psychologistUserId,
        VerificationStatus decision,
        String reason,
        Instant occurredAt
) implements AuditEvent {

    public PsychologistVerifiedEvent {
        Objects.requireNonNull(adminId, "adminId es obligatorio");
        Objects.requireNonNull(psychologistUserId, "psychologistUserId es obligatorio");
        Objects.requireNonNull(decision, "decision es obligatoria");
        if (occurredAt == null) occurredAt = Instant.now();
    }

    public PsychologistVerifiedEvent(UUID adminId, UUID psychologistUserId, VerificationStatus decision, String reason) {
        this(adminId, psychologistUserId, decision, reason, null);
    }

    @Override public UUID actorId() { return adminId; }

    @Override public AuditEventType eventType() {
        return decision == VerificationStatus.REJECTED
                ? AuditEventType.PSYCHOLOGIST_REJECTED
                : AuditEventType.PSYCHOLOGIST_VERIFIED;
    }

    @Override public String targetEntity() { return "PSYCHOLOGIST_PROFILE"; }
    @Override public String targetId() { return psychologistUserId.toString(); }
    @Override public Map<String, Object> metadata() { return Map.of("decision", decision.name()); }
}