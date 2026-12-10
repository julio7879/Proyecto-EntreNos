package com.entrenos.event;

import com.entrenos.model.AuditLog;
import com.entrenos.repository.AuditLogRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Observer único de auditoría (RF-17, RN-07).
 *
 * Escucha cualquier {@link AuditEvent} publicado con ApplicationEventPublisher y lo
 * persiste en audit_logs (solo INSERT). Es la ÚNICA clase que escribe con AuditLogRepository.
 *
 * Se ejecuta de forma síncrona dentro de la transacción del servicio que publica:
 * si la operación de negocio hace rollback, el registro de auditoría también,
 * así nunca quedan eventos "fantasma".
 */
@Component
public class AuditEventListener {

    private static final Logger log = LoggerFactory.getLogger(AuditEventListener.class);

    private static final int MAX_TARGET_ENTITY = 40;
    private static final int MAX_TARGET_ID = 64;
    private static final int MAX_REASON = 255;

    private final AuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper;

    public AuditEventListener(AuditLogRepository auditLogRepository, ObjectMapper objectMapper) {
        this.auditLogRepository = auditLogRepository;
        this.objectMapper = objectMapper;
    }

    @EventListener
    public void onAuditEvent(AuditEvent event) {
        AuditLog entry = new AuditLog(
                event.actorId(),
                event.eventType().name(),
                truncate(event.targetEntity(), MAX_TARGET_ENTITY),
                truncate(event.targetId(), MAX_TARGET_ID),
                truncate(event.reason(), MAX_REASON),
                toJson(event),
                event.occurredAt()
        );
        auditLogRepository.save(entry);
        log.debug("Auditoría registrada: {} -> {}", event.eventType(), event.targetId());
    }

    private String toJson(AuditEvent event) {
        if (event.metadata() == null || event.metadata().isEmpty()) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(event.metadata());
        } catch (JsonProcessingException e) {
            // El evento se registra igual; solo se pierde la metadata adicional.
            log.warn("No se pudo serializar la metadata del evento {}", event.eventType(), e);
            return null;
        }
    }

    private static String truncate(String value, int max) {
        if (value == null) return null;
        return value.length() <= max ? value : value.substring(0, max);
    }
}