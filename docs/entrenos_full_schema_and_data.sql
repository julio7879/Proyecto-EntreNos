-- ============================================================
-- EntreNos MVP - Script completo Schema + Data
-- Compatible con: PostgreSQL 14+ / MySQL 8+ / H2
-- Fecha: Diciembre 2026
-- ============================================================

-- Limpieza (opcional - cuidado en producción)
-- DROP TABLE IF EXISTS audit_logs, diagnostic_assessments, reports, reactions,
--                      posts, forum_moderators, forums, categories,
--                      psychologist_profiles, platform_metrics_seed, users CASCADE;

-- ------------------------------------------------------------
-- SCHEMA
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
    id                UUID PRIMARY KEY,
    alias             VARCHAR(40)  NOT NULL UNIQUE,
    password_hash     VARCHAR(255) NOT NULL,
    role              VARCHAR(20)  NOT NULL,
    accepted_legal_at TIMESTAMP,
    created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS psychologist_profiles (
    user_id             UUID PRIMARY KEY REFERENCES users(id),
    full_name           VARCHAR(120) NOT NULL,
    photo_url           VARCHAR(500),
    license_number      VARCHAR(60)  NOT NULL UNIQUE,
    city                VARCHAR(80),
    specialty           VARCHAR(100),
    contact_info        VARCHAR(160),
    verification_status VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    verified_by         UUID,
    verified_at         TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
    id                UUID PRIMARY KEY,
    slug              VARCHAR(50)  NOT NULL UNIQUE,
    name              VARCHAR(80)  NOT NULL,
    description       TEXT,
    color_hex         VARCHAR(7),
    ambient_audio_url VARCHAR(300),
    is_sensitive      BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS forums (
    id                UUID PRIMARY KEY,
    category_id       UUID         NOT NULL REFERENCES categories(id),
    creator_id        UUID         NOT NULL REFERENCES users(id),
    title             VARCHAR(140) NOT NULL,
    description       VARCHAR(500),
    is_verified_forum BOOLEAN DEFAULT FALSE,
    status            VARCHAR(20)  DEFAULT 'ACTIVE',
    created_at        TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_forums_cat_ver ON forums (category_id, is_verified_forum, created_at);

CREATE TABLE IF NOT EXISTS forum_moderators (
    forum_id    UUID NOT NULL REFERENCES forums(id),
    user_id     UUID NOT NULL REFERENCES users(id),
    assigned_by UUID,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (forum_id, user_id)
);

CREATE TABLE IF NOT EXISTS posts (
    id               UUID PRIMARY KEY,
    forum_id         UUID  NOT NULL REFERENCES forums(id),
    author_id        UUID  NOT NULL REFERENCES users(id),
    parent_post_id   UUID  REFERENCES posts(id),
    content          TEXT  NOT NULL,
    was_ai_rewritten BOOLEAN DEFAULT FALSE,
    status           VARCHAR(20) NOT NULL DEFAULT 'VISIBLE',
    hidden_reason    VARCHAR(255),
    created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_posts_forum ON posts (forum_id, status, created_at);

CREATE TABLE IF NOT EXISTS reactions (
    id            UUID PRIMARY KEY,
    post_id       UUID        NOT NULL REFERENCES posts(id),
    user_id       UUID        NOT NULL REFERENCES users(id),
    reaction_type VARCHAR(40) NOT NULL,
    created_at    TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (post_id, user_id, reaction_type)
);

CREATE TABLE IF NOT EXISTS reports (
    id          UUID PRIMARY KEY,
    post_id     UUID NOT NULL REFERENCES posts(id),
    reporter_id UUID NOT NULL REFERENCES users(id),
    reason      VARCHAR(255),
    status      VARCHAR(20) DEFAULT 'OPEN',
    resolved_by UUID,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS diagnostic_assessments (
    id                       UUID PRIMARY KEY,
    user_id                  UUID NOT NULL REFERENCES users(id),
    answers_json             TEXT,
    scores_by_category_json  TEXT,
    recommended_category_ids TEXT,
    created_at               TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id            UUID PRIMARY KEY,
    actor_id      UUID,
    event_type    VARCHAR(50) NOT NULL,
    target_entity VARCHAR(40),
    target_id     VARCHAR(64),
    reason        VARCHAR(255),
    metadata_json TEXT,
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS platform_metrics_seed (
    metric_key         VARCHAR(50) PRIMARY KEY,
    synthetic_baseline INT NOT NULL,
    updated_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- DATA (UUIDs fijos para reproducibilidad)
-- ------------------------------------------------------------

-- Métricas sintéticas
INSERT INTO platform_metrics_seed (metric_key, synthetic_baseline) VALUES
('community_users', 120),
('verified_psychologists', 8)
ON CONFLICT DO NOTHING;

-- Categorías
INSERT INTO categories (id, slug, name, description, color_hex, is_sensitive) VALUES
('a1000000-0000-0000-0000-000000000001', 'prevencion-suicidio', 'Prevención del suicidio',
 'Espacio seguro para hablar de ideación suicida y buscar apoyo.', '#5B7C8D', TRUE),
('a1000000-0000-0000-0000-000000000002', 'depresion', 'Depresión',
 'Comparte y encuentra comprensión sobre la depresión.', '#6B8E9F', FALSE),
('a1000000-0000-0000-0000-000000000003', 'adicciones', 'Adicciones',
 'Apoyo mutuo en procesos de recuperación.', '#7A9E8E', FALSE),
('a1000000-0000-0000-0000-000000000004', 'historias-anonimas', 'Historias anónimas',
 'Cuenta tu historia sin miedo a ser juzgado.', '#8B7B9E', FALSE),
('a1000000-0000-0000-0000-000000000005', 'motivacion', 'Motivación',
 'Mensajes de esperanza y motivación diaria.', '#9E8B7A', FALSE)
ON CONFLICT DO NOTHING;

-- Usuarios de prueba
-- password123  BCrypt cost 10: $2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy
-- admin123     BCrypt cost 10: $2a$10$8.UnVuG9HHgffUDAlk8qfOuVGkqRzgVylUeQlr8P5xqJqJqJqJqJq  (usar el generado por la app)

INSERT INTO users (id, alias, password_hash, role, accepted_legal_at, created_at) VALUES
('b1000000-0000-0000-0000-000000000001', 'admin',
 '$2a$10$EqKcp1WFKVQISheBxmXq0eQ.xYxYxYxYxYxYxYxYxYxYxYxYxYxYu', -- reemplazar por hash real de admin123
 'ADMIN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('b1000000-0000-0000-0000-000000000002', 'BrisaSerena42',
 '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', -- password123
 'ANONYMOUS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('b1000000-0000-0000-0000-000000000003', 'DrLuna',
 '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', -- password123
 'PSYCHOLOGIST', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;

INSERT INTO psychologist_profiles (user_id, full_name, photo_url, license_number, city, specialty, contact_info, verification_status, verified_at) VALUES
('b1000000-0000-0000-0000-000000000003', 'Dra. Camila Luna',
 'https://via.placeholder.com/150', 'PSI-2024-8841', 'Cúcuta',
 'Psicología Clínica', 'consultas@ejemplo.com', 'VERIFIED', CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;

-- Foros de ejemplo
INSERT INTO forums (id, category_id, creator_id, title, description, is_verified_forum, status, created_at) VALUES
('c1000000-0000-0000-0000-000000000001',
 'a1000000-0000-0000-0000-000000000002',
 'b1000000-0000-0000-0000-000000000003',
 'Acompañamiento en episodios depresivos',
 'Foro verificado para compartir herramientas y apoyo.',
 TRUE, 'ACTIVE', CURRENT_TIMESTAMP),
('c1000000-0000-0000-0000-000000000002',
 'a1000000-0000-0000-0000-000000000004',
 'b1000000-0000-0000-0000-000000000002',
 'Mi historia de hoy',
 'Espacio libre para contar lo que sientes.',
 FALSE, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;

-- Post de ejemplo
INSERT INTO posts (id, forum_id, author_id, content, was_ai_rewritten, status, created_at) VALUES
('d1000000-0000-0000-0000-000000000001',
 'c1000000-0000-0000-0000-000000000002',
 'b1000000-0000-0000-0000-000000000002',
 'Hoy me siento un poco mejor. Quería compartirlo con ustedes. Gracias por este espacio.',
 FALSE, 'VISIBLE', CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;
