package com.entrenos.repository;

import com.entrenos.model.Report;
import com.entrenos.model.ReportStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ReportRepository extends JpaRepository<Report, UUID> {
    boolean existsByPostIdAndReporterIdAndStatus(UUID postId, UUID reporterId, ReportStatus status);
    List<Report> findByPostIdAndStatus(UUID postId, ReportStatus status);
}
