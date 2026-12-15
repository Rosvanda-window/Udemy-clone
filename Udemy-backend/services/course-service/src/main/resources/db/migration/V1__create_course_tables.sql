-- course_db: categories, courses, curriculum (sections and lectures), and the two event tables.

CREATE TABLE categories (
    id         UUID         PRIMARY KEY,
    slug       VARCHAR(120) NOT NULL UNIQUE,
    name       VARCHAR(120) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ  NOT NULL,
    updated_at TIMESTAMPTZ  NOT NULL
);

CREATE TABLE courses (
    id               UUID          PRIMARY KEY,
    slug             VARCHAR(220)  NOT NULL UNIQUE,         -- made from the title, never changes
    instructor_id    UUID          NOT NULL,                -- Keycloak user id
    instructor_name  VARCHAR(255)  NOT NULL,                -- snapshot when the course was created
    category_id      UUID REFERENCES categories (id),
    title            VARCHAR(255)  NOT NULL,
    subtitle         VARCHAR(255),
    description      TEXT,
    level            VARCHAR(20)   NOT NULL,
    language         VARCHAR(50)   NOT NULL,
    price            NUMERIC(12,2) NOT NULL DEFAULT 0,      -- USD, 0 = free
    thumbnail_key    VARCHAR(500),
    status           VARCHAR(20)   NOT NULL,                -- DRAFT, IN_REVIEW, PUBLISHED, REJECTED, UNPUBLISHED
    rejection_reason TEXT,
    student_count    INT           NOT NULL DEFAULT 0,      -- kept from enrollment.created
    rating_count     INT           NOT NULL DEFAULT 0,      -- kept from review.created / review.updated
    rating_average   NUMERIC(3,2)  NOT NULL DEFAULT 0,
    star1_count      INT           NOT NULL DEFAULT 0,
    star2_count      INT           NOT NULL DEFAULT 0,
    star3_count      INT           NOT NULL DEFAULT 0,
    star4_count      INT           NOT NULL DEFAULT 0,
    star5_count      INT           NOT NULL DEFAULT 0,
    published_at     TIMESTAMPTZ,
    created_at       TIMESTAMPTZ   NOT NULL,
    updated_at       TIMESTAMPTZ   NOT NULL
);

CREATE INDEX idx_courses_status ON courses (status);
CREATE INDEX idx_courses_instructor ON courses (instructor_id);
CREATE INDEX idx_courses_category ON courses (category_id);

CREATE TABLE course_learning_points (
    course_id UUID         NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    position  INT          NOT NULL,
    text      VARCHAR(500) NOT NULL,
    PRIMARY KEY (course_id, position)
);

CREATE TABLE course_requirements (
    course_id UUID         NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    position  INT          NOT NULL,
    text      VARCHAR(500) NOT NULL,
    PRIMARY KEY (course_id, position)
);

CREATE TABLE sections (
    id         UUID         PRIMARY KEY,
    course_id  UUID         NOT NULL REFERENCES courses (id),
    title      VARCHAR(255) NOT NULL,
    position   INT          NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL,
    updated_at TIMESTAMPTZ  NOT NULL
);

CREATE INDEX idx_sections_course ON sections (course_id, position);

CREATE TABLE lectures (
    id               UUID         PRIMARY KEY,
    section_id       UUID         NOT NULL REFERENCES sections (id),
    course_id        UUID         NOT NULL REFERENCES courses (id),   -- same as the section's course (for fast queries)
    title            VARCHAR(255) NOT NULL,
    type             VARCHAR(20)  NOT NULL,                           -- VIDEO or ARTICLE
    position         INT          NOT NULL,
    free_preview     BOOLEAN      NOT NULL DEFAULT FALSE,
    status           VARCHAR(20)  NOT NULL,                           -- UPLOADING, PROCESSING, READY, ERROR
    article          TEXT,
    video_name       VARCHAR(255),
    duration_seconds INT          NOT NULL DEFAULT 0,
    mux_upload_id    VARCHAR(100),
    mux_asset_id     VARCHAR(100),
    mux_playback_id  VARCHAR(100),
    created_at       TIMESTAMPTZ  NOT NULL,
    updated_at       TIMESTAMPTZ  NOT NULL
);

CREATE INDEX idx_lectures_section ON lectures (section_id, position);
CREATE INDEX idx_lectures_course ON lectures (course_id);
CREATE INDEX idx_lectures_mux_upload ON lectures (mux_upload_id);
CREATE INDEX idx_lectures_mux_asset ON lectures (mux_asset_id);

-- Events waiting to be sent to RabbitMQ (outbox pattern), shape from OutboxEvent in common-lib.
CREATE TABLE outbox_events (
    id          UUID         PRIMARY KEY,
    routing_key VARCHAR(100) NOT NULL,
    payload     TEXT         NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL,
    updated_at  TIMESTAMPTZ  NOT NULL,
    sent_at     TIMESTAMPTZ
);

CREATE INDEX idx_outbox_events_unsent ON outbox_events (created_at) WHERE sent_at IS NULL;

-- Events this service has already handled (shape from ProcessedEvent in common-lib).
CREATE TABLE processed_events (
    event_id     UUID         PRIMARY KEY,
    routing_key  VARCHAR(100) NOT NULL,
    processed_at TIMESTAMPTZ  NOT NULL,
    created_at   TIMESTAMPTZ  NOT NULL,
    updated_at   TIMESTAMPTZ  NOT NULL
);
