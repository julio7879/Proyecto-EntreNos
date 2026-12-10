package com.entrenos.strategy;

import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Puntaje ponderado por dimensión (RF-16).
 *
 * Preguntas (mismo orden que diagnostic.html, questionId = índice + 1):
 *  1. ¿Cómo te has sentido emocionalmente?        (5 = bien      -> se INVIERTE)
 *  2. ¿Has tenido pensamientos difíciles?         (5 = muchos)
 *  3. ¿Qué tanto apoyo sientes que tienes?        (5 = mucho     -> se INVIERTE)
 *  4. ¿Desánimo o pérdida de interés?             (5 = mucho)
 *  5. Nivel de energía y motivación               (5 = alto      -> se INVIERTE)
 *  6. ¿Necesitas un espacio seguro para expresarte? (5 = mucho)
 *
 * Cada respuesta se convierte en "necesidad" 0..1 y se reparte entre categorías
 * según la matriz de pesos. Puntaje de categoría = promedio ponderado * 100.
 *
 * SUPUESTO: los pesos son una propuesta inicial del equipo de desarrollo, no un
 * instrumento clínico. Ajustarlos con el psicólogo asesor si lo hay.
 */
@Component
public class WeightedDiagnosticScoringStrategy implements DiagnosticScoringStrategy {

    static final String SUICIDE_PREVENTION = "prevencion-suicidio";
    static final String DEPRESSION = "depresion";
    static final String ADDICTIONS = "adicciones";
    static final String ANONYMOUS_STORIES = "historias-anonimas";
    static final String MOTIVATION = "motivacion";

    /** Pregunta 2 con puntaje >= 4 -> mostrar líneas de ayuda. */
    private static final int CRISIS_QUESTION_ID = 2;
    private static final int CRISIS_THRESHOLD = 4;

    private static final Map<Integer, Boolean> INVERTED = Map.of(
            1, true, 2, false, 3, true, 4, false, 5, true, 6, false
    );

    /** questionId -> (slug de categoría -> peso) */
    private static final Map<Integer, Map<String, Double>> WEIGHTS = Map.of(
            1, Map.of(DEPRESSION, 1.0, SUICIDE_PREVENTION, 0.5, MOTIVATION, 0.5, ANONYMOUS_STORIES, 0.3),
            2, Map.of(SUICIDE_PREVENTION, 1.0, DEPRESSION, 0.5, ADDICTIONS, 0.5, ANONYMOUS_STORIES, 0.3),
            3, Map.of(ANONYMOUS_STORIES, 0.6, SUICIDE_PREVENTION, 0.5, ADDICTIONS, 0.4, DEPRESSION, 0.3),
            4, Map.of(DEPRESSION, 1.0, MOTIVATION, 0.6, SUICIDE_PREVENTION, 0.3),
            5, Map.of(MOTIVATION, 1.0, DEPRESSION, 0.5, ADDICTIONS, 0.2),
            6, Map.of(ANONYMOUS_STORIES, 1.0, SUICIDE_PREVENTION, 0.3, ADDICTIONS, 0.3)
    );

    /** En empate se sugiere primero lo más general/positivo y al final lo más sensible. */
    private static final Map<String, Integer> TIE_BREAK = Map.of(
            MOTIVATION, 0, ANONYMOUS_STORIES, 1, DEPRESSION, 2, ADDICTIONS, 3, SUICIDE_PREVENTION, 4
    );

    @Override
    public Map<String, Double> scoreByCategory(Map<Integer, Integer> answers) {
        Map<String, Double> weightedSum = new HashMap<>();
        Map<String, Double> totalWeight = new HashMap<>();

        answers.forEach((questionId, score) -> {
            Map<String, Double> weights = WEIGHTS.get(questionId);
            if (weights == null) return;
            double need = toNeed(score, INVERTED.getOrDefault(questionId, false));
            weights.forEach((slug, weight) -> {
                weightedSum.merge(slug, weight * need, Double::sum);
                totalWeight.merge(slug, weight, Double::sum);
            });
        });

        Map<String, Double> result = new LinkedHashMap<>();
        weightedSum.forEach((slug, sum) -> {
            double score = sum / totalWeight.get(slug) * 100.0;
            result.put(slug, Math.round(score * 10.0) / 10.0);   // 1 decimal
        });
        return result;
    }

    @Override
    public boolean requiresCrisisSupport(Map<Integer, Integer> answers) {
        Integer score = answers.get(CRISIS_QUESTION_ID);
        return score != null && score >= CRISIS_THRESHOLD;
    }

    @Override
    public int tieBreakOrder(String categorySlug) {
        return TIE_BREAK.getOrDefault(categorySlug, Integer.MAX_VALUE);
    }

    /** Convierte escala 1..5 a necesidad 0..1 (invirtiendo si la pregunta es positiva). */
    private static double toNeed(int score, boolean inverted) {
        int severity = inverted ? 6 - score : score;
        return (severity - 1) / 4.0;
    }
}