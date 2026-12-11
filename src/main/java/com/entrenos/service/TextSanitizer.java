package com.entrenos.service;

import com.entrenos.exception.ApiException;
import org.springframework.stereotype.Component;

import java.text.Normalizer;
import java.util.regex.Pattern;

/**
 * Sanitización de texto plano (RF-08, HU-05 escenario 2): normaliza, elimina caracteres de control,
 * rechaza etiquetas HTML/scripts y valida longitud.
 */
@Component
public class TextSanitizer {

    private static final Pattern HTML_TAG = Pattern.compile("<\\s*/?\\s*[a-zA-Z!?][^>]*>");
    private static final Pattern SCRIPT_URI = Pattern.compile("(?i)\\b(?:javascript|vbscript)\\s*:|\\bdata:[a-z]+/");
    private static final Pattern CONTROL_CHARS = Pattern.compile("[\\p{Cc}&&[^\\n\\t]]");

    public String sanitize(String raw, String field, int min, int max) {
        String text = raw == null ? "" : Normalizer.normalize(raw, Normalizer.Form.NFC);
        text = text.replace("\r\n", "\n");
        text = CONTROL_CHARS.matcher(text).replaceAll("").strip();

        if (HTML_TAG.matcher(text).find() || SCRIPT_URI.matcher(text).find()) {
            throw ApiException.badRequest("INVALID_CONTENT",
                    "El campo " + field + " solo admite texto plano (sin etiquetas HTML, scripts ni enlaces embebidos).");
        }
        int length = text.codePointCount(0, text.length());
        if (length < min || length > max) {
            throw ApiException.badRequest("INVALID_LENGTH",
                    "El campo " + field + " debe tener entre " + min + " y " + max + " caracteres.");
        }
        return text;
    }

    /** Igual que {@link #sanitize} pero admite vacío/null (campos opcionales). */
    public String sanitizeOptional(String raw, String field, int max) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        return sanitize(raw, field, 0, max);
    }
}
