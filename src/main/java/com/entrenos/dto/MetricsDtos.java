package com.entrenos.dto;

/** DTOs de métricas públicas del home (RF-18, RN-10). */
public class MetricsDtos {

    private MetricsDtos() {}

    /** Cada valor = base_sintetica + conteo_real. */
    public record PublicMetricsResponse(
            long communityUsers,
            long verifiedPsychologists,
            long activeForums
    ) {}
}