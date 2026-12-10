package com.entrenos.event;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/**
 * Contrato común de los eventos de dominio auditables (patrón Observer).
 *
 * Los servicios de negocio SOLO publican implementaciones de esta interfaz con
 * ApplicationEventPublisher; {@link AuditEventListener} es el único que persiste.
 * Para auditar algo nuevo basta con crear otro record que la implemente (OCP):
 * no hay que tocar el listener.
 *
 * IMPORTANTE (RN-01): metadata() nunca debe incluir PII ni el texto de publicaciones.
 */
public interface AuditEvent {

    /** Usuario que provocó el evento (puede ser null si fue el sistema). */
    UUID actorId();

    AuditEventType eventType();

    /** Nombre lógico de la entidad afectada (máx. 40 caracteres). */
    String targetEntity();

    /** Identificador de la entidad afectada (máx. 64 caracteres). */
    String targetId();

    /** Motivo legible (máx. 255 caracteres). */
    default String reason() {
        return null;
    }

    /** Datos adicionales no sensibles; se guardan como JSON. */
    default Map<String, Object> metadata() {
        return Map.of();
    }

    /** Marca de tiempo UTC del evento (RNF-09). */
    Instant occurredAt();
}