package com.entrenos.strategy;

import java.util.Map;

/**
 * Estrategia de cálculo del diagnóstico (DIP + OCP).
 * DiagnosticService depende de esta interfaz; si el equipo o un psicólogo
 * definen otra fórmula, se crea otra implementación sin tocar el servicio.
 */
public interface DiagnosticScoringStrategy {

    /**
     * @param answers questionId (1..6) -> puntaje (1..5), ya validado
     * @return slug de categoría -> puntaje de afinidad 0..100
     */
    Map<String, Double> scoreByCategory(Map<Integer, Integer> answers);

    /** true si las respuestas indican que se deben mostrar líneas de ayuda en crisis. */
    boolean requiresCrisisSupport(Map<Integer, Integer> answers);

    /**
     * Desempate cuando dos categorías tienen el mismo puntaje (menor = primero).
     * Por defecto no hay preferencia.
     */
    default int tieBreakOrder(String categorySlug) {
        return 0;
    }
}