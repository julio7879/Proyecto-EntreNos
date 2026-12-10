package com.entrenos.controller;

import com.entrenos.model.Role;
import com.entrenos.model.VerificationStatus;
import com.entrenos.repository.ForumRepository;
import com.entrenos.repository.PsychologistProfileRepository;
import com.entrenos.repository.UserRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/metrics")
public class MetricsController {

    private final UserRepository userRepository;
    private final PsychologistProfileRepository psychologistRepo;
    private final ForumRepository forumRepository;

    // Base sintética según el documento
    private static final int SYNTHETIC_USERS = 120;
    private static final int SYNTHETIC_PSYCHOLOGISTS = 8;

    public MetricsController(UserRepository userRepository,
                             PsychologistProfileRepository psychologistRepo,
                             ForumRepository forumRepository) {
        this.userRepository = userRepository;
        this.psychologistRepo = psychologistRepo;
        this.forumRepository = forumRepository;
    }

    @GetMapping("/public")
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
