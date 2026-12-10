package com.entrenos.controller;

import com.entrenos.dto.DiagnosticDtos.AssessmentHistoryItem;
import com.entrenos.dto.DiagnosticDtos.AssessmentRequest;
import com.entrenos.dto.DiagnosticDtos.AssessmentResponse;
import com.entrenos.service.DiagnosticService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * Diagnóstico emocional (RF-15, RF-16, HU-09). Solo usuarios ANONYMOUS autenticados.
 * Controller delgado: valida el DTO, obtiene el userId del JWT y delega.
 */
@RestController
@RequestMapping("/api/v1/diagnostics")
@PreAuthorize("hasRole('ANONYMOUS')")
public class DiagnosticController {

    private final DiagnosticService diagnosticService;

    public DiagnosticController(DiagnosticService diagnosticService) {
        this.diagnosticService = diagnosticService;
    }

    @PostMapping("/assessments")
    @ResponseStatus(HttpStatus.CREATED)
    public AssessmentResponse createAssessment(@Valid @RequestBody AssessmentRequest request,
                                               Authentication authentication) {
        return diagnosticService.createAssessment(currentUserId(authentication), request);
    }

    @GetMapping("/history")
    public List<AssessmentHistoryItem> history(Authentication authentication) {
        return diagnosticService.getHistory(currentUserId(authentication));
    }

    /** JwtAuthFilter guarda el UUID del usuario como "name" de la autenticación. */
    private static UUID currentUserId(Authentication authentication) {
        return UUID.fromString(authentication.getName());
    }
}