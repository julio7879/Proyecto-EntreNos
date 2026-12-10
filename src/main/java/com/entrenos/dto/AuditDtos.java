package com.entrenos.dto;

import java.time.Instant;
import java.util.List;

/** DTOs de consulta de auditoría (RF-17, HU-10). Solo lectura: no hay DTOs de edición. */
public class AuditDtos {

    private AuditDtos() {}

    public record AuditLogDto(
            String id,
            String actorId,
            String actorAlias,      // alias público (no es PII, RN-01)
            String eventType,
            String targetEntity,
            String targetId,
            String reason,
            String metadataJson,
            Instant createdAt       // ISO-8601 UTC (RNF-09)
    ) {}

    public record AuditLogPageResponse(
            List<AuditLogDto> items,
            int page,
            int size,
            long totalElements,
            int totalPages
    ) {}
}