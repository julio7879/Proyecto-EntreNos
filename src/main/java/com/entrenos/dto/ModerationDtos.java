package com.entrenos.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public class ModerationDtos {

    public record AnalyzeRequest(@NotBlank @Size(min = 5, max = 2000) String content) {}

    public enum Decision { SAFE, NEEDS_REWRITE, CRISIS_RISK }

    public enum Engine { GEMINI_API, LOCAL_DICTIONARY }

    public record CrisisAlert(
            boolean triggered,
            List<String> helplines
    ) {
        public static final CrisisAlert INACTIVE = new CrisisAlert(false, List.of());

        public static final CrisisAlert ACTIVE = new CrisisAlert(true, List.of(
                "Línea 106 (Colombia) - Atención en crisis",
                "Línea 123 - Emergencias",
                "https://www.iasp.info/suicidalthoughts/ - Recursos internacionales"
        ));
    }

    public record ModerationResult(
            Decision decision,
            Engine engineUsed,
            String originalText,
            String suggestedText,
            String reason,
            CrisisAlert crisisAlert
    ) {}
}
