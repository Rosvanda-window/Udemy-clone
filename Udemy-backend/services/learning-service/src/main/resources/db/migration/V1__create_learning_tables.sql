-- learning_db: enrollments, finished lectures, reviews, and the two event tables.

CREATE TABLE enrollments (
    id               UUID        PRIMARY KEY,
    user_id          UUID        NOT NULL,                 -- Keycloak user id
    course_id        UUID        NOT NULL,
    last_lecture_id  UUID,                                 -- where to continue
    completed_at     TIMESTAMPTZ,                          -- set once, when progress first reaches 100%
    certificate_key  VARCHAR(500),                         -- S3 key of the certificate PDF
    created_at       TIMESTAMPTZ NOT NULL,
    updated_at       TIMESTAMPTZ NOT NULL,
    CONSTRAINT uq_enrollment_user_course UNIQUE (user_id, course_id)
);

CREATE INDEX idx_enrollments_user ON enrollments (user_id, created_at DESC);

CREATE TABLE lecture_completions (
    id            UUID        PRIMARY KEY,
    enrollment_id UUID        NOT NULL REFERENCES enrollments (id),
    lecture_id    UUID        NOT NULL,
    completed_at  TIMESTAMPTZ NOT NULL,
    CONSTRAINT uq_completion UNIQUE (enrollment_id, lecture_id)
);

CREATE TABLE reviews (
    id          UUID          PRIMARY KEY,
    course_id   UUID          NOT NULL,
    user_id     UUID          NOT NULL,
    author_name VARCHAR(255)  NOT NULL,
    rating      INT           NOT NULL CHECK (rating BETWEEN 1 AND 5),
    text        VARCHAR(2000) NOT NULL DEFAULT '',
    created_at  TIMESTAMPTZ   NOT NULL,
    updated_at  TIMESTAMPTZ   NOT NULL,
    CONSTRAINT uq_review_user_course UNIQUE (user_id, course_id)
);

CREATE INDEX idx_reviews_course ON reviews (course_id, created_at DESC);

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
