package com.entrenos.event;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/** Un usuario ANONYMOUS completó una evaluación diagnóstica (RF-15/RF-16). */
public record DiagnosticCompletedEvent(
        UUID userId,
        UUID assessmentId,
        List<String> recommendedCategorySlugs,
        Instant occurredAt
) implements AuditEvent {

    public DiagnosticCompletedEvent {
        Objects.requireNonNull(userId, "userId es obligatorio");
        Objects.requireNonNull(assessmentId, "assessmentId es obligatorio");
        recommendedCategorySlugs = recommendedCategorySlugs == null ? List.of() : List.copyOf(recommendedCategorySlugs);
        if (occurredAt == null) occurredAt = Instant.now();
    }

    public DiagnosticCompletedEvent(UUID userId, UUID assessmentId, List<String> recommendedCategorySlugs) {
        this(userId, assessmentId, recommendedCategorySlugs, null);
    }

    @Override public UUID actorId() { return userId; }
    @Override public AuditEventType eventType() { return AuditEventType.DIAGNOSTIC_COMPLETED; }
    @Override public String targetEntity() { return "DIAGNOSTIC_ASSESSMENT"; }
    @Override public String targetId() { return assessmentId.toString(); }
    @Override public Map<String, Object> metadata() { return Map.of("recommendedCategories", recommendedCategorySlugs); }
}