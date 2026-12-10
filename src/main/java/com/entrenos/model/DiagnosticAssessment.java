package com.entrenos.model;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

/**
 * Evaluación diagnóstica de un usuario ANONYMOUS (RF-15, HU-09).
 * Cada intento es un registro nuevo: el historial nunca se sobreescribe.
 * No contiene PII (RN-01): solo el UUID interno del usuario y sus respuestas 1-5.
 */
@Entity
@Table(name = "diagnostic_assessments")
public class DiagnosticAssessment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(updatable = false, nullable = false)
    private UUID id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    /** JSON: [{"questionId":1,"score":4}, ...] */
    @Column(name = "answers_json", columnDefinition = "TEXT", updatable = false)
    private String answersJson;

    /** JSON: {"depresion":72.5,"motivacion":60.0, ...} (slug de categoría -> puntaje 0-100) */
    @Column(name = "scores_by_category_json", columnDefinition = "TEXT", updatable = false)
    private String scoresByCategoryJson;

    /** JSON: ["uuid-categoria-1","uuid-categoria-2","uuid-categoria-3"] (Top 3 en orden) */
    @Column(name = "recommended_category_ids", columnDefinition = "TEXT", updatable = false)
    private String recommendedCategoryIds;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected DiagnosticAssessment() {}

    public DiagnosticAssessment(UUID userId, String answersJson, String scoresByCategoryJson,
                                String recommendedCategoryIds) {
        this.userId = userId;
        this.answersJson = answersJson;
        this.scoresByCategoryJson = scoresByCategoryJson;
        this.recommendedCategoryIds = recommendedCategoryIds;
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public String getAnswersJson() { return answersJson; }
    public String getScoresByCategoryJson() { return scoresByCategoryJson; }
    public String getRecommendedCategoryIds() { return recommendedCategoryIds; }
    public Instant getCreatedAt() { return createdAt; }
}