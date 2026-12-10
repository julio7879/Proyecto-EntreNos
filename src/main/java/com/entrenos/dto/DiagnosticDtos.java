package com.entrenos.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/** DTOs del módulo de diagnóstico emocional (RF-15, RF-16, HU-09). */
public class DiagnosticDtos {

    private DiagnosticDtos() {}

    /** Una respuesta: pregunta 1..6, puntaje en escala 1..5. */
    public record AnswerDto(
            @NotNull @Min(1) @Max(6) Integer questionId,
            @NotNull @Min(1) @Max(5) Integer score
    ) {}

    /** POST /api/v1/diagnostics/assessments  ->  { "answers": [ { "questionId": 1, "score": 4 }, ... ] } */
    public record AssessmentRequest(
            @NotNull @Size(min = 6, max = 6, message = "Debes responder las 6 preguntas.")
            List<@Valid @NotNull AnswerDto> answers
    ) {}

    public record CategoryScoreDto(
            String id,
            String slug,
            String name,
            String colorHex,
            boolean sensitive,
            double score          // 0 - 100
    ) {}

    public record RecommendedForumDto(
            String id,
            String title,
            String description,
            String categoryId,
            String categoryName,
            @JsonProperty("isVerifiedForum") boolean verifiedForum
    ) {}

    /** Líneas de ayuda que el frontend debe mostrar si suggested = true. */
    public record CrisisSupportDto(
            boolean suggested,
            List<String> helplines
    ) {}

    /** 201 Created */
    public record AssessmentResponse(
            String assessmentId,
            Instant createdAt,
            List<CategoryScoreDto> recommendedCategories,   // Top 3
            List<RecommendedForumDto> recommendedForums,    // hasta 3
            CrisisSupportDto crisisSupport
    ) {}

    /** Un elemento de GET /api/v1/diagnostics/history */
    public record AssessmentHistoryItem(
            String assessmentId,
            Instant createdAt,
            List<AnswerDto> answers,
            Map<String, Double> scoresByCategory,           // slug -> 0-100
            List<CategoryScoreDto> recommendedCategories
    ) {}
}