package com.entrenos.controller;

import com.entrenos.dto.MetricsDtos.PublicMetricsResponse;
import com.entrenos.service.MetricsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Métricas públicas del home (RF-18, RN-10). Endpoint público (ver SecurityConfig).
 * Ya no inyecta repositorios: delega todo en MetricsService.
 */
@RestController
@RequestMapping("/api/v1/metrics")
public class MetricsController {

    private final MetricsService metricsService;

    public MetricsController(MetricsService metricsService) {
        this.metricsService = metricsService;
    }

    @GetMapping("/public")
    public PublicMetricsResponse publicMetrics() {
        return metricsService.getPublicMetrics();
    }
}