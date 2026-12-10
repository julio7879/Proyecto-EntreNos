package com.entrenos.service;

import com.entrenos.dto.ModerationDtos.ModerationResult;
import com.entrenos.strategy.LocalDictionaryModerationStrategy;
import com.entrenos.strategy.ModerationStrategy;
import org.springframework.stereotype.Service;

@Service
public class ModerationOrchestratorService {

    private final ModerationStrategy localStrategy;

    public ModerationOrchestratorService(LocalDictionaryModerationStrategy localStrategy) {
        this.localStrategy = localStrategy;
    }

    public ModerationResult analyze(String text) {
        // En el MVP usamos el motor local (siempre disponible).
        // Cuando haya GEMINI_API_KEY se puede agregar el Strategy + Fallback real.
        if (text == null || text.trim().length() < 5) {
            return new ModerationResult(
                    "NEEDS_REWRITE",
                    "LOCAL_DICTIONARY",
                    text,
                    "Por favor escribe un mensaje un poco más largo para que la comunidad pueda apoyarte mejor.",
                    "El texto es demasiado corto.",
                    new com.entrenos.dto.ModerationDtos.CrisisAlert(false, java.util.List.of())
            );
        }
        return localStrategy.analyze(text);
    }
}
