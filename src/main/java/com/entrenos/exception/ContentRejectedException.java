package com.entrenos.exception;

import com.entrenos.dto.ModerationDtos.ModerationResult;

/**
 * El filtro preventivo no aprobó el texto de una publicación (NEEDS_REWRITE o CRISIS_RISK).
 * Se devuelve el resultado completo para que el frontend muestre la sugerencia o el modal de crisis.
 */
public class ContentRejectedException extends RuntimeException {

    private final transient ModerationResult result;

    public ContentRejectedException(ModerationResult result) {
        super(result.reason());
        this.result = result;
    }

    public ModerationResult getResult() { return result; }
}
