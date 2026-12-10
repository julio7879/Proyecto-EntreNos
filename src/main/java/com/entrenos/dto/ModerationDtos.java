package com.entrenos.dto;

import java.util.List;

public class ModerationDtos {

    public record AnalyzeRequest(String content) {}

    public record CrisisAlert(
            boolean triggered,
            List<String> helplines
    ) {}

    public record ModerationResult(
            String decision,          // SAFE, NEEDS_REWRITE, CRISIS_RISK
            String engineUsed,        // GEMINI_API or LOCAL_DICTIONARY
            String originalText,
            String suggestedText,
            String reason,
            CrisisAlert crisisAlert
    ) {}
}
