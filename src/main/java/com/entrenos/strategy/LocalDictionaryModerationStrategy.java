package com.entrenos.strategy;

import com.entrenos.dto.ModerationDtos.CrisisAlert;
import com.entrenos.dto.ModerationDtos.Decision;
import com.entrenos.dto.ModerationDtos.Engine;
import com.entrenos.dto.ModerationDtos.ModerationResult;
import org.springframework.stereotype.Component;

import java.util.regex.Pattern;

@Component
public class LocalDictionaryModerationStrategy implements ModerationStrategy {

    private static final Pattern OFFENSIVE_WORDS = Pattern.compile(
            "\\b(?:est[uú]pid[oa]s?|estupidez|estupideces|idiotas?|imb[eé]cil(?:es)?|"
                    + "basuras?|in[uú]til(?:es)?|mierdas?|pendej[oa]s?|hijueput[ao]s?|gonorreas?|maricas?)\\b",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    @Override
    public ModerationResult analyze(String text) {
        if (OFFENSIVE_WORDS.matcher(text).find()) {
            return new ModerationResult(
                    Decision.NEEDS_REWRITE, Engine.LOCAL_DICTIONARY, text,
                    "Me cuesta aceptar lo ocurrido. Quiero expresar cómo me siento con respeto.",
                    "Se detectó lenguaje que puede resultar hiriente para otros participantes.",
                    CrisisAlert.INACTIVE
            );
        }

        return new ModerationResult(
                Decision.SAFE, Engine.LOCAL_DICTIONARY, text, null,
                "El texto es seguro para publicar.", CrisisAlert.INACTIVE
        );
    }
}
