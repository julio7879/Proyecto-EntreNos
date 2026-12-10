package com.entrenos.repository;

import com.entrenos.model.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.repository.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Repositorio de SOLO INSERT y SELECT (RN-07).
 *
 * Extiende {@link Repository} (no JpaRepository) a propósito: así no existen
 * delete(), deleteAll(), saveAll(), etc. Nadie puede borrar auditoría desde el código.
 *
 * Escritura: únicamente {@link com.entrenos.event.AuditEventListener}.
 * Lectura:   únicamente {@link com.entrenos.service.AuditQueryService} (panel ADMIN).
 */
public interface AuditLogRepository extends Repository<AuditLog, UUID> {

    /** INSERT. Los ids se generan siempre nuevos, nunca se hace merge de uno existente. */
    AuditLog save(AuditLog auditLog);

    Optional<AuditLog> findById(UUID id);

    Page<AuditLog> findByCreatedAtBetweenOrderByCreatedAtDesc(Instant from, Instant to, Pageable pageable);

    Page<AuditLog> findByEventTypeAndCreatedAtBetweenOrderByCreatedAtDesc(String eventType, Instant from, Instant to,
                                                                          Pageable pageable);

    // Se conservan por compatibilidad con código existente (solo lectura).
    List<AuditLog> findByEventTypeOrderByCreatedAtDesc(String eventType);

    List<AuditLog> findAllByOrderByCreatedAtDesc();
}