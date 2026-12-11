package com.entrenos.config;

import com.entrenos.dto.ModerationDtos.Decision;
import com.entrenos.dto.ModerationDtos.ModerationResult;
import com.entrenos.exception.ApiException;
import com.entrenos.exception.ContentRejectedException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.List;

/**
 * Traduce los errores de negocio al formato estándar del SRS:
 * {@code { "error": { "code": "...", "message": "...", "details": [] } }}.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    public record ErrorBody(String code, String message, List<String> details) {}

    public record ErrorResponse(ErrorBody error) {}

    public record ContentRejectedResponse(ErrorBody error, ModerationResult moderation) {}

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ErrorResponse> handleApi(ApiException ex) {
        return ResponseEntity.status(ex.getStatus()).body(error(ex.getCode(), ex.getMessage()));
    }

    @ExceptionHandler(ContentRejectedException.class)
    public ResponseEntity<ContentRejectedResponse> handleRejected(ContentRejectedException ex) {
        ModerationResult result = ex.getResult();
        String code = result.decision() == Decision.CRISIS_RISK ? "CRISIS_RISK" : "CONTENT_NEEDS_REWRITE";
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                .body(new ContentRejectedResponse(new ErrorBody(code, result.reason(), List.of()), result));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<ErrorResponse> handleUnreadable(Exception ex) {
        // No se incluye el payload original para no filtrar borradores en la respuesta ni en logs.
        return ResponseEntity.badRequest().body(error("INVALID_PAYLOAD", "La solicitud tiene un formato inválido."));
    }

    private static ErrorResponse error(String code, String message) {
        return new ErrorResponse(new ErrorBody(code, message, List.of()));
    }
}
