-- ============================================================
-- EntreNos - Datos semilla (Seed Data)
-- Contraseñas BCrypt (cost 12):
--   password123  → $2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4.G2oQ.YqKzqKzqK  (placeholder, se genera en runtime)
--   admin123     → se genera en runtime por DataInitializer
-- Nota: El DataInitializer de Java tiene prioridad y genera los hashes correctos.
-- Este archivo sirve como referencia y para bases externas (PostgreSQL/MySQL).
-- ============================================================

-- Métricas sintéticas
MERGE INTO platform_metrics_seed (metric_key, synthetic_baseline, updated_at)
KEY (metric_key)
VALUES ('community_users', 120, CURRENT_TIMESTAMP);

MERGE INTO platform_metrics_seed (metric_key, synthetic_baseline, updated_at)
KEY (metric_key)
VALUES ('verified_psychologists', 8, CURRENT_TIMESTAMP);

-- Las 5 categorías se insertan desde DataInitializer.java
-- para garantizar UUIDs consistentes con el resto de la app.
-- Si usas PostgreSQL/MySQL externo puedes descomentar y adaptar:

/*
INSERT INTO categories (id, slug, name, description, color_hex, is_sensitive) VALUES
('11111111-1111-1111-1111-111111111101', 'prevencion-suicidio', 'Prevención del suicidio',
 'Espacio seguro para hablar de ideación suicida y buscar apoyo.', '#5B7C8D', TRUE),
('11111111-1111-1111-1111-111111111102', 'depresion', 'Depresión',
 'Comparte y encuentra comprensión sobre la depresión.', '#6B8E9F', FALSE),
('11111111-1111-1111-1111-111111111103', 'adicciones', 'Adicciones',
 'Apoyo mutuo en procesos de recuperación.', '#7A9E8E', FALSE),
('11111111-1111-1111-1111-111111111104', 'historias-anonimas', 'Historias anónimas',
 'Cuenta tu historia sin miedo a ser juzgado.', '#8B7B9E', FALSE),
('11111111-1111-1111-1111-111111111105', 'motivacion', 'Motivación',
 'Mensajes de esperanza y motivación diaria.', '#9E8B7A', FALSE);
*/
