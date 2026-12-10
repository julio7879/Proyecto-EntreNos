package com.entrenos.event;

import com.entrenos.dto.ModerationDtos.Engine;
import com.entrenos.model.AuditLog;
import com.entrenos.repository.AuditLogRepository;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class AuditEventListener {

    private final AuditLogRepository auditLogs;

    public AuditEventListener(AuditLogRepository auditLogs) {
        this.auditLogs = auditLogs;
    }

    @EventListener
    public void onFilterTriggered(FilterTriggeredEvent event) {
        save("FILTER_TRIGGERED", event.actorId(), event.engineUsed());
    }

    @EventListener
    public void onCrisisAlert(CrisisAlertEvent event) {
        save("CRISIS_ALERT_SHOWN", event.actorId(), event.engineUsed());
    }

    private void save(String eventType, UUID actorId, Engine engine) {
        AuditLog log = new AuditLog();
        log.setActorId(actorId);
        log.setEventType(eventType);
        log.setTargetEntity("MODERATION");
        log.setMetadataJson("{\"engineUsed\":\"" + engine.name() + "\"}");
        auditLogs.save(log);
    }
}
