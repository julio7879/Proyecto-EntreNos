-- ============================================================
-- EntreNos - Schema SQL (compatible H2 / PostgreSQL / MySQL)
-- ============================================================

-- USERS (anonimato estricto - sin PII)
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY,
    alias           VARCHAR(40)  NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(20)  NOT NULL,  -- ANONYMOUS | PSYCHOLOGIST | ADMIN
    accepted_legal_at TIMESTAMP,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- PSYCHOLOGIST PROFILES (1:1 con users)
CREATE TABLE IF NOT EXISTS psychologist_profiles (
    user_id             UUID PRIMARY KEY,
    full_name           VARCHAR(120) NOT NULL,
    photo_url           VARCHAR(500),
    license_number      VARCHAR(60)  NOT NULL UNIQUE,
    city                VARCHAR(80),
    specialty           VARCHAR(100),
    contact_info        VARCHAR(160),
    verification_status VARCHAR(20)  NOT NULL DEFAULT 'PENDING', -- PENDING | VERIFIED | REJECTED
    verified_by         UUID,
    verified_at         TIMESTAMP,
    CONSTRAINT fk_psych_user FOREIGN KEY (user_id) REFERENCES users(id)
);

-- CATEGORIES
CREATE TABLE IF NOT EXISTS categories (
    id                  UUID PRIMARY KEY,
    slug                VARCHAR(50)  NOT NULL UNIQUE,
    name                VARCHAR(80)  NOT NULL,
    description         TEXT,
    color_hex           VARCHAR(7),
    ambient_audio_url   VARCHAR(300),
    is_sensitive        BOOLEAN DEFAULT FALSE
);

-- FORUMS
CREATE TABLE IF NOT EXISTS forums (
    id                  UUID PRIMARY KEY,
    category_id         UUID         NOT NULL,
    creator_id          UUID         NOT NULL,
    title               VARCHAR(140) NOT NULL,
    description         VARCHAR(500),
    is_verified_forum   BOOLEAN DEFAULT FALSE,
    status              VARCHAR(20)  DEFAULT 'ACTIVE',
    created_at          TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_forum_category FOREIGN KEY (category_id) REFERENCES categories(id),
    CONSTRAINT fk_forum_creator  FOREIGN KEY (creator_id)  REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_forums_category_verified
    ON forums (category_id, is_verified_forum DESC, created_at DESC);

-- FORUM MODERATORS
CREATE TABLE IF NOT EXISTS forum_moderators (
    forum_id    UUID NOT NULL,
    user_id     UUID NOT NULL,
    assigned_by UUID,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (forum_id, user_id),
    CONSTRAINT fk_fm_forum FOREIGN KEY (forum_id) REFERENCES forums(id),
    CONSTRAINT fk_fm_user  FOREIGN KEY (user_id)  REFERENCES users(id)
);

-- POSTS (solo texto)
CREATE TABLE IF NOT EXISTS posts (
    id               UUID PRIMARY KEY,
    forum_id         UUID         NOT NULL,
    author_id        UUID         NOT NULL,
    parent_post_id   UUID,
    content          TEXT         NOT NULL,
    was_ai_rewritten BOOLEAN DEFAULT FALSE,
    status           VARCHAR(20)  NOT NULL DEFAULT 'VISIBLE', -- VISIBLE | HIDDEN
    hidden_reason    VARCHAR(255),
    created_at       TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_post_forum  FOREIGN KEY (forum_id)       REFERENCES forums(id),
    CONSTRAINT fk_post_author FOREIGN KEY (author_id)      REFERENCES users(id),
    CONSTRAINT fk_post_parent FOREIGN KEY (parent_post_id) REFERENCES posts(id)
);

CREATE INDEX IF NOT EXISTS idx_posts_forum_status
    ON posts (forum_id, status, created_at);

-- REACTIONS
CREATE TABLE IF NOT EXISTS reactions (
    id            UUID PRIMARY KEY,
    post_id       UUID        NOT NULL,
    user_id       UUID        NOT NULL,
    reaction_type VARCHAR(40) NOT NULL, -- ME_IDENTIFICO | TE_APOYO | GRACIAS_POR_COMPARTIR
    created_at    TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_reaction UNIQUE (post_id, user_id, reaction_type),
    CONSTRAINT fk_react_post FOREIGN KEY (post_id) REFERENCES posts(id),
    CONSTRAINT fk_react_user FOREIGN KEY (user_id) REFERENCES users(id)
);

-- REPORTS
CREATE TABLE IF NOT EXISTS reports (
    id          UUID PRIMARY KEY,
    post_id     UUID         NOT NULL,
    reporter_id UUID         NOT NULL,
    reason      VARCHAR(255),
    status      VARCHAR(20)  DEFAULT 'OPEN', -- OPEN | RESOLVED | DISMISSED
    resolved_by UUID,
    created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_report_post FOREIGN KEY (post_id)     REFERENCES posts(id),
    CONSTRAINT fk_report_user FOREIGN KEY (reporter_id) REFERENCES users(id)
);

-- DIAGNOSTIC ASSESSMENTS
CREATE TABLE IF NOT EXISTS diagnostic_assessments (
    id                        UUID PRIMARY KEY,
    user_id                   UUID NOT NULL,
    answers_json              TEXT,
    scores_by_category_json   TEXT,
    recommended_category_ids  TEXT,
    created_at                TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_diag_user FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_diag_user_date
    ON diagnostic_assessments (user_id, created_at DESC);

-- AUDIT LOGS (solo INSERT / SELECT - inmutable)
CREATE TABLE IF NOT EXISTS audit_logs (
    id            UUID PRIMARY KEY,
    actor_id      UUID,
    event_type    VARCHAR(50)  NOT NULL,
    target_entity VARCHAR(40),
    target_id     VARCHAR(64),
    reason        VARCHAR(255),
    metadata_json TEXT,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_type_date
    ON audit_logs (event_type, created_at DESC);

-- PLATFORM METRICS SEED
CREATE TABLE IF NOT EXISTS platform_metrics_seed (
    metric_key         VARCHAR(50) PRIMARY KEY,
    synthetic_baseline INT         NOT NULL,
    updated_at         TIMESTAMP   DEFAULT CURRENT_TIMESTAMP
);
