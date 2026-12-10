package com.entrenos.repository;

import com.entrenos.model.DiagnosticAssessment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface DiagnosticAssessmentRepository extends JpaRepository<DiagnosticAssessment, UUID> {

    /** Historial cronológico (más reciente primero). Usa el índice idx_diag_user_date. */
    List<DiagnosticAssessment> findByUserIdOrderByCreatedAtDesc(UUID userId);
}