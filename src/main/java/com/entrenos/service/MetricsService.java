package com.entrenos.service;

import com.entrenos.dto.MetricsDtos.PublicMetricsResponse;
import com.entrenos.model.PlatformMetricSeed;
import com.entrenos.model.Role;
import com.entrenos.model.VerificationStatus;
import com.entrenos.repository.ForumRepository;
import com.entrenos.repository.PlatformMetricSeedRepository;
import com.entrenos.repository.PsychologistProfileRepository;
import com.entrenos.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Métricas públicas híbridas (RF-18, RN-10): valor = base_sintetica + conteo_real.
 * La base sintética se lee de platform_metrics_seed; si falta una clave se usa 0.
 */
@Service
public class MetricsService {

    private static final Logger log = LoggerFactory.getLogger(MetricsService.class);
    private static final String ACTIVE_STATUS = "ACTIVE";

    private final PlatformMetricSeedRepository seedRepository;
    private final UserRepository userRepository;
    private final PsychologistProfileRepository psychologistRepository;
    private final ForumRepository forumRepository;

    public MetricsService(PlatformMetricSeedRepository seedRepository,
                          UserRepository userRepository,
                          PsychologistProfileRepository psychologistRepository,
                          ForumRepository forumRepository) {
        this.seedRepository = seedRepository;
        this.userRepository = userRepository;
        this.psychologistRepository = psychologistRepository;
        this.forumRepository = forumRepository;
    }

    @Transactional(readOnly = true)
    public PublicMetricsResponse getPublicMetrics() {
        long realCommunityUsers = userRepository.countByRole(Role.ANONYMOUS);
        long realVerifiedPsychologists = psychologistRepository.countByVerificationStatus(VerificationStatus.VERIFIED);
        long realActiveForums = forumRepository.countByStatus(ACTIVE_STATUS);

        return new PublicMetricsResponse(
                baseline(PlatformMetricSeed.COMMUNITY_USERS) + realCommunityUsers,
                baseline(PlatformMetricSeed.VERIFIED_PSYCHOLOGISTS) + realVerifiedPsychologists,
                baseline(PlatformMetricSeed.ACTIVE_FORUMS) + realActiveForums
        );
    }

    private long baseline(String key) {
        return seedRepository.findById(key)
                .map(PlatformMetricSeed::getSyntheticBaseline)
                .map(Integer::longValue)
                .orElseGet(() -> {
                    log.debug("Sin base sintética para '{}', se usa 0", key);
                    return 0L;
                });
    }
}