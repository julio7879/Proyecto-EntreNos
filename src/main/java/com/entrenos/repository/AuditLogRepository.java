package com.entrenos.repository;

import com.entrenos.model.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {
    List<AuditLog> findByEventTypeOrderByCreatedAtDesc(String eventType);
    List<AuditLog> findAllByOrderByCreatedAtDesc();
}
