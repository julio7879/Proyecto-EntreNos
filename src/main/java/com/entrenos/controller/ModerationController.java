package com.entrenos.controller;

import com.entrenos.dto.ModerationDtos.AnalyzeRequest;
import com.entrenos.dto.ModerationDtos.ModerationResult;
import com.entrenos.service.ModerationOrchestratorService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/moderation")
public class ModerationController {

    private final ModerationOrchestratorService moderationService;

    public ModerationController(ModerationOrchestratorService moderationService) {
        this.moderationService = moderationService;
    }

    @PostMapping("/analyze")
    public ModerationResult analyze(@RequestBody AnalyzeRequest request) {
        return moderationService.analyze(request.content());
    }
}
