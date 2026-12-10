package com.entrenos.model;

import jakarta.persistence.*;
import org.hibernate.annotations.Immutable;

import java.time.Instant;
import java.util.UUID;

/**
 * Registro de auditoría INMUTABLE (RF-17, RN-07).
 * - Solo se crea por constructor (sin setters).
 * - @Immutable: Hibernate nunca emite UPDATE sobre esta entidad.
 * - @PreUpdate / @PreRemove: bloquean cualquier intento de modificar o borrar.
 * - Todas las columnas son updatable = false.
 * La única clase que lo crea es {@link com.entrenos.event.AuditEventListener}.
 */
@Entity
@Immutable
@Table(name = "audit_logs")
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(updatable = false, nullable = false)
    private UUID id;

    @Column(name = "actor_id", updatable = false)
    private UUID actorId;

    @Column(name = "event_type", nullable = false, length = 50, updatable = false)
    private String eventType;

    @Column(name = "target_entity", length = 40, updatable = false)
    private String targetEntity;

    @Column(name = "target_id", length = 64, updatable = false)
    private String targetId;

    @Column(length = 255, updatable = false)
    private String reason;

    @Column(name = "metadata_json", columnDefinition = "TEXT", updatable = false)
    private String metadataJson;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /** Requerido por JPA. No usar en código de negocio. */
    protected AuditLog() {}

    public AuditLog(UUID actorId, String eventType, String targetEntity, String targetId,
                    String reason, String metadataJson, Instant createdAt) {
        this.actorId = actorId;
        this.eventType = eventType;
        this.targetEntity = targetEntity;
        this.targetId = targetId;
        this.reason = reason;
        this.metadataJson = metadataJson;
        this.createdAt = createdAt != null ? createdAt : Instant.now();
    }

    @PreUpdate
    @PreRemove
    void preventMutation() {
        throw new IllegalStateException("audit_logs es inmutable (RN-07): no se permite UPDATE ni DELETE.");
    }

    public UUID getId() { return id; }
    public UUID getActorId() { return actorId; }
    public String getEventType() { return eventType; }
    public String getTargetEntity() { return targetEntity; }
    public String getTargetId() { return targetId; }
    public String getReason() { return reason; }
    public String getMetadataJson() { return metadataJson; }
    public Instant getCreatedAt() { return createdAt; }
}