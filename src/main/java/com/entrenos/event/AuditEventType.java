package com.entrenos.event;

/** Tipos de evento críticos registrados en audit_logs (RF-17). */
public enum AuditEventType {
    PSYCHOLOGIST_VERIFIED,
    PSYCHOLOGIST_REJECTED,
    POST_HIDDEN,
    MODERATOR_ASSIGNED,
    FILTER_TRIGGERED,
    CRISIS_ALERT_SHOWN,
    DIAGNOSTIC_COMPLETED
}