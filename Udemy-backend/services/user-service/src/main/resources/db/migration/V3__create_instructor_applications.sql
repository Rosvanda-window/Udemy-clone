-- A learner asks to become an instructor. An admin approves or rejects.
CREATE TABLE instructor_applications (
    id          UUID         PRIMARY KEY,
    user_id     UUID         NOT NULL REFERENCES users (id),
    headline    VARCHAR(255) NOT NULL,
    bio         TEXT         NOT NULL,
    expertise   TEXT         NOT NULL,
    status      VARCHAR(20)  NOT NULL,   -- PENDING, APPROVED or REJECTED
    reason      TEXT,                    -- why it was rejected
    reviewed_by UUID,                    -- the admin's user id
    created_at  TIMESTAMPTZ  NOT NULL,
    updated_at  TIMESTAMPTZ  NOT NULL,
    reviewed_at TIMESTAMPTZ
);

-- One person can have only one PENDING application at a time (the database enforces it).
CREATE UNIQUE INDEX uq_instructor_applications_pending
    ON instructor_applications (user_id) WHERE status = 'PENDING';

CREATE INDEX idx_instructor_applications_status ON instructor_applications (status, created_at);
