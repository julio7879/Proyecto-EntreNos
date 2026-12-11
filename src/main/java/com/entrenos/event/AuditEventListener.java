package com.entrenos.event;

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
        save("FILTER_TRIGGERED", event.actorId(), "MODERATION", null, null,
                "{\"engineUsed\":\"" + event.engineUsed().name() + "\"}");
    }

    @EventListener
    public void onCrisisAlert(CrisisAlertEvent event) {
        save("CRISIS_ALERT_SHOWN", event.actorId(), "MODERATION", null, null,
                "{\"engineUsed\":\"" + event.engineUsed().name() + "\"}");
    }

    @EventListener
    public void onPostHidden(PostHiddenEvent event) {
        save("POST_HIDDEN", event.actorId(), "POST", event.postId(), event.reason(),
                "{\"forumId\":\"" + event.forumId() + "\",\"resolvedReports\":" + event.resolvedReports() + "}");
    }

    @EventListener
    public void onModeratorAssigned(ModeratorAssignedEvent event) {
        save("MODERATOR_ASSIGNED", event.actorId(), "FORUM", event.forumId(), null,
                "{\"moderatorId\":\"" + event.moderatorId() + "\"}");
    }

    private void save(String eventType, UUID actorId, String targetEntity, UUID targetId,
                      String reason, String metadataJson) {
        AuditLog log = new AuditLog();
        log.setActorId(actorId);
        log.setEventType(eventType);
        log.setTargetEntity(targetEntity);
        log.setTargetId(targetId != null ? targetId.toString() : null);
        log.setReason(reason);
        log.setMetadataJson(metadataJson);
        auditLogs.save(log);
    }
}
