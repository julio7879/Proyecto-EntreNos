package com.entrenos.repository;

import com.entrenos.model.PlatformMetricSeed;
import org.springframework.data.repository.Repository;

import java.util.List;
import java.util.Optional;

/** Solo lectura: la base sintética se carga desde data.sql. */
public interface PlatformMetricSeedRepository extends Repository<PlatformMetricSeed, String> {

    Optional<PlatformMetricSeed> findById(String metricKey);

    List<PlatformMetricSeed> findAll();
}