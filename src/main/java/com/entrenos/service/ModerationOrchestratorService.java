package com.entrenos.service;

import com.entrenos.dto.ModerationDtos.CrisisAlert;
import com.entrenos.dto.ModerationDtos.Decision;
import com.entrenos.dto.ModerationDtos.Engine;
import com.entrenos.dto.ModerationDtos.ModerationResult;
import com.entrenos.event.CrisisAlertEvent;
import com.entrenos.event.FilterTriggeredEvent;
import com.entrenos.strategy.CrisisDetector;
import com.entrenos.strategy.GeminiModerationStrategy;
import com.entrenos.strategy.LocalDictionaryModerationStrategy;
import com.entrenos.strategy.ModerationStrategy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class ModerationOrchestratorService {

    private static final Logger LOGGER = LoggerFactory.getLogger(ModerationOrchestratorService.class);

    private final CrisisDetector crisisDetector;
    private final GeminiModerationStrategy geminiStrategy;
    private final ModerationStrategy localStrategy;
    private final ApplicationEventPublisher events;

    public ModerationOrchestratorService(CrisisDetector crisisDetector, GeminiModerationStrategy geminiStrategy,
                                         LocalDictionaryModerationStrategy localStrategy,
                                         ApplicationEventPublisher events) {
        this.crisisDetector = crisisDetector;
        this.geminiStrategy = geminiStrategy;
        this.localStrategy = localStrategy;
        this.events = events;
    }

    public ModerationResult analyze(String text) {
        return analyze(text, null);
    }

    public ModerationResult analyze(String text, UUID actorId) {
        ModerationResult result = classify(text);
        switch (result.decision()) {
            case NEEDS_REWRITE -> events.publishEvent(new FilterTriggeredEvent(actorId, result.engineUsed()));
            case CRISIS_RISK -> events.publishEvent(new CrisisAlertEvent(actorId, result.engineUsed()));
            case SAFE -> { }
        }
        return result;
    }

    private ModerationResult classify(String text) {
        if (crisisDetector.detectsRisk(text)) {
            return new ModerationResult(
                    Decision.CRISIS_RISK, Engine.LOCAL_DICTIONARY, text, null,
                    "Se detectaron indicios de ideación de autolesión o suicidio.", CrisisAlert.ACTIVE
            );
        }
        if (text == null || text.strip().length() < 5) {
            return new ModerationResult(
                    Decision.NEEDS_REWRITE, Engine.LOCAL_DICTIONARY, text,
                    "Por favor escribe un mensaje un poco más largo para que la comunidad pueda apoyarte mejor.",
                    "El texto es demasiado corto.", CrisisAlert.INACTIVE
            );
        }
        if (geminiStrategy.isConfigured()) {
            try {
                return geminiStrategy.analyze(text);
            } catch (GeminiModerationStrategy.UnavailableException e) {
                LOGGER.debug("Moderación con respaldo local. {}", e.getMessage());
            }
        }
        return localStrategy.analyze(text);
    }
}
