package com.entrenos.service;

import com.entrenos.model.VerificationStatus;
import com.entrenos.repository.ForumRepository;
import com.entrenos.repository.PsychologistProfileRepository;
import com.entrenos.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Service
public class MetricsService {

    // Base sintética según el documento
    private static final int SYNTHETIC_USERS = 120;
    private static final int SYNTHETIC_PSYCHOLOGISTS = 8;

    private final UserRepository userRepository;
    private final PsychologistProfileRepository psychologistRepo;
    private final ForumRepository forumRepository;

    public MetricsService(UserRepository userRepository,
                          PsychologistProfileRepository psychologistRepo,
                          ForumRepository forumRepository) {
        this.userRepository = userRepository;
        this.psychologistRepo = psychologistRepo;
        this.forumRepository = forumRepository;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> publicMetrics() {
        long realUsers = userRepository.count();
        long realPsych = psychologistRepo.countByVerificationStatus(VerificationStatus.VERIFIED);
        long forums = forumRepository.count();

        return Map.of(
                "communityUsers", SYNTHETIC_USERS + realUsers,
                "verifiedPsychologists", SYNTHETIC_PSYCHOLOGISTS + realPsych,
                "activeForums", forums
        );
    }
}
