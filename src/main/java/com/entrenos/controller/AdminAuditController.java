package com.entrenos.controller;

import com.entrenos.dto.AuditDtos.AuditLogPageResponse;
import com.entrenos.service.AuditQueryService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;

/**
 * Consulta de auditoría (RF-17, HU-10). Solo ADMIN.
 * Solo existe GET: no hay endpoints de edición ni borrado (RN-07).
 *
 * Ejemplo: GET /api/v1/admin/audit-logs?eventType=POST_HIDDEN&from=2026-12-01T00:00:00Z&to=2026-12-31T23:59:59Z&page=0&size=50
 */
@RestController
@RequestMapping("/api/v1/admin/audit-logs")
@PreAuthorize("hasRole('ADMIN')")
public class AdminAuditController {

    private final AuditQueryService auditQueryService;

    public AdminAuditController(AuditQueryService auditQueryService) {
        this.auditQueryService = auditQueryService;
    }

    @GetMapping
    public AuditLogPageResponse search(
            @RequestParam(required = false) String eventType,
            @RequestParam(required = false) Instant from,   // ISO-8601 UTC
            @RequestParam(required = false) Instant to,     // ISO-8601 UTC
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return auditQueryService.search(eventType, from, to, page, size);
    }
}