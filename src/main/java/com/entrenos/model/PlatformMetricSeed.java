package com.entrenos.model;

import jakarta.persistence.*;

import java.time.Instant;

/**
 * Base sintética de métricas públicas (RN-10).
 * Claves usadas: community_users, verified_psychologists, active_forums (opcional).
 */
@Entity
@Table(name = "platform_metrics_seed")
public class PlatformMetricSeed {

    public static final String COMMUNITY_USERS = "community_users";
    public static final String VERIFIED_PSYCHOLOGISTS = "verified_psychologists";
    public static final String ACTIVE_FORUMS = "active_forums";

    @Id
    @Column(name = "metric_key", length = 50)
    private String metricKey;

    @Column(name = "synthetic_baseline", nullable = false)
    private int syntheticBaseline;

    @Column(name = "updated_at")
    private Instant updatedAt;

    protected PlatformMetricSeed() {}

    public String getMetricKey() { return metricKey; }
    public int getSyntheticBaseline() { return syntheticBaseline; }
    public Instant getUpdatedAt() { return updatedAt; }
}