package com.entrenos.strategy;

import org.springframework.stereotype.Component;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

@Component
public class CrisisDetector {

    private static final Pattern DIACRITICS = Pattern.compile("\\p{M}+");
    private static final Pattern SEPARATORS = Pattern.compile("[^\\p{L}\\p{N}]+");
    private static final Pattern CRISIS = Pattern.compile(
            "\\b(?:suicid\\p{L}*|(?:me )?quiero morir|matarme|autolesion\\p{L}*|"
                    + "cortarme|no quiero (?:vivir|seguir vivi(?:r|endo))|acabar con todo|"
                    + "quitarme la vida|hacerme dano)\\b");

    public boolean detectsRisk(String text) {
        if (text == null) {
            return false;
        }
        String normalized = Normalizer.normalize(text.toLowerCase(Locale.ROOT), Normalizer.Form.NFD);
        normalized = DIACRITICS.matcher(normalized).replaceAll("");
        normalized = SEPARATORS.matcher(normalized).replaceAll(" ");
        return CRISIS.matcher(normalized).find();
    }
}
