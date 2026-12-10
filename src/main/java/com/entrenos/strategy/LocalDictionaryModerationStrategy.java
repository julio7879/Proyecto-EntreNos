package com.entrenos.strategy;

import com.entrenos.dto.ModerationDtos.CrisisAlert;
import com.entrenos.dto.ModerationDtos.ModerationResult;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;

@Component
public class LocalDictionaryModerationStrategy implements ModerationStrategy {

    private static final List<String> CRISIS_KEYWORDS = List.of(
            "suicidarme", "me quiero morir", "quiero morir", "matarme", "autolesion",
            "cortarme", "no quiero vivir", "acabar con todo", "suicid"
    );

    private static final List<String> OFFENSIVE_KEYWORDS = List.of(
            "estupido", "estúpido", "idiota", "imbecil", "imbécil", "basura", "inutil",
            "inútil", "mierda", "pendejo", "hijueputa", "gonorrea", "marica"
    );

    @Override
    public ModerationResult analyze(String text) {
        String lower = text.toLowerCase(Locale.ROOT);

        // Crisis detection first
        for (String kw : CRISIS_KEYWORDS) {
            if (lower.contains(kw)) {
                return new ModerationResult(
                        "CRISIS_RISK",
                        "LOCAL_DICTIONARY",
                        text,
                        null,
                        "Se detectaron indicios de ideación de autolesión o suicidio.",
                        new CrisisAlert(true, List.of(
                                "Línea 106 (Colombia) - Atención en crisis",
                                "Línea 123 - Emergencias",
                                "https://www.iasp.info/suicidalthoughts/ - Recursos internacionales"
                        ))
                );
            }
        }

        // Offensive language
        for (String kw : OFFENSIVE_KEYWORDS) {
            if (lower.contains(kw)) {
                String suggested = text
                        .replaceAll("(?i)estúpido|estupido", "difícil de entender")
                        .replaceAll("(?i)idiota|imbécil|imbecil", "persona que está pasando por un momento complicado")
                        .replaceAll("(?i)basura|inútil|inutil", "situación complicada");
                return new ModerationResult(
                        "NEEDS_REWRITE",
                        "LOCAL_DICTIONARY",
                        text,
                        suggested,
                        "Se detectó lenguaje que puede resultar hiriente para otros participantes.",
                        new CrisisAlert(false, List.of())
                );
            }
        }

        return new ModerationResult(
                "SAFE",
                "LOCAL_DICTIONARY",
                text,
                null,
                "El texto es seguro para publicar.",
                new CrisisAlert(false, List.of())
        );
    }
}
