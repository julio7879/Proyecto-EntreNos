package com.entrenos.service;

import com.entrenos.dto.AuditDtos.AuditLogDto;
import com.entrenos.dto.AuditDtos.AuditLogPageResponse;
import com.entrenos.event.AuditEventType;
import com.entrenos.model.AuditLog;
import com.entrenos.model.User;
import com.entrenos.repository.AuditLogRepository;
import com.entrenos.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Consulta de auditoría para el panel ADMIN (RF-17, HU-10).
 * Es de SOLO LECTURA: no expone ninguna operación de escritura.
 * (La escritura la hace exclusivamente AuditEventListener.)
 */
@Service
public class AuditQueryService {

    private static final int DEFAULT_SIZE = 50;
    private static final int MAX_SIZE = 200;
    /** Límite superior por defecto cuando no se envía "to". */
    private static final Instant FAR_FUTURE = Instant.parse("9999-12-31T23:59:59Z");

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    public AuditQueryService(AuditLogRepository auditLogRepository, UserRepository userRepository) {
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public AuditLogPageResponse search(String eventType, Instant from, Instant to, Integer page, Integer size) {
        String type = normalizeEventType(eventType);
        Instant start = from != null ? from : Instant.EPOCH;
        Instant end = to != null ? to : FAR_FUTURE;
        if (start.isAfter(end)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "'from' no puede ser posterior a 'to'.");
        }

        Pageable pageable = PageRequest.of(
                page == null || page < 0 ? 0 : page,
                size == null || size < 1 ? DEFAULT_SIZE : Math.min(size, MAX_SIZE));

        Page<AuditLog> result = type == null
                ? auditLogRepository.findByCreatedAtBetweenOrderByCreatedAtDesc(start, end, pageable)
                : auditLogRepository.findByEventTypeAndCreatedAtBetweenOrderByCreatedAtDesc(type, start, end, pageable);

        Map<UUID, String> aliases = loadAliases(result.getContent());

        List<AuditLogDto> items = result.getContent().stream()
                .map(a -> new AuditLogDto(
                        a.getId().toString(),
                        a.getActorId() != null ? a.getActorId().toString() : null,
                        a.getActorId() != null ? aliases.get(a.getActorId()) : null,
                        a.getEventType(),
                        a.getTargetEntity(),
                        a.getTargetId(),
                        a.getReason(),
                        a.getMetadataJson(),
                        a.getCreatedAt()))
                .toList();

        return new AuditLogPageResponse(items, result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages());
    }

    /** Valida eventType contra el enum para devolver 400 claro en vez de lista vacía. */
    private static String normalizeEventType(String eventType) {
        if (eventType == null || eventType.isBlank()) return null;
        try {
            return AuditEventType.valueOf(eventType.trim().toUpperCase(Locale.ROOT)).name();
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "eventType inválido. Valores permitidos: " + Arrays.toString(AuditEventType.values()));
        }
    }

    /** Un solo SELECT para resolver los alias de todos los actores de la página. */
    private Map<UUID, String> loadAliases(List<AuditLog> logs) {
        Set<UUID> actorIds = logs.stream()
                .map(AuditLog::getActorId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        if (actorIds.isEmpty()) return Map.of();
        return userRepository.findAllById(actorIds).stream()
                .collect(Collectors.toMap(User::getId, User::getAlias));
    }
}