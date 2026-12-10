package com.entrenos.controller;

import com.entrenos.dto.ModerationDtos.AnalyzeRequest;
import com.entrenos.dto.ModerationDtos.ModerationResult;
import com.entrenos.service.ModerationOrchestratorService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/moderation")
public class ModerationController {

    private final ModerationOrchestratorService moderationService;

    public ModerationController(ModerationOrchestratorService moderationService) {
        this.moderationService = moderationService;
    }

    @PostMapping("/analyze")
    public ModerationResult analyze(@Valid @RequestBody AnalyzeRequest request, Authentication authentication) {
        return moderationService.analyze(request.content(), UUID.fromString(authentication.getName()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public void invalidDraft() {
        // Evita que Spring incluya el borrador rechazado en el log de validación.
    }
}
