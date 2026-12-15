-- order_db: wishlist, cart, orders, and the two event tables.

-- A course the learner saved for later. Title and price are read from course-service when needed.
CREATE TABLE wishlist_items (
    id         UUID        PRIMARY KEY,
    user_id    UUID        NOT NULL,
    course_id  UUID        NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT uq_wishlist UNIQUE (user_id, course_id)
);

-- A paid course the learner wants to buy. The price is read from course-service, and saved in the order at checkout.
CREATE TABLE cart_items (
    id         UUID        PRIMARY KEY,
    user_id    UUID        NOT NULL,
    course_id  UUID        NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT uq_cart UNIQUE (user_id, course_id)
);

-- Order numbers: ORD-yyyyMMdd-NNNNNN. The sequence never starts again, so a number is never used twice.
CREATE SEQUENCE order_number_seq START 1;

CREATE TABLE orders (
    id                       UUID          PRIMARY KEY,
    order_number             VARCHAR(25)   NOT NULL UNIQUE,
    user_id                  UUID          NOT NULL,
    buyer_email              VARCHAR(255)  NOT NULL,   -- from the token at checkout
    buyer_name               VARCHAR(255)  NOT NULL,
    status                   VARCHAR(20)   NOT NULL,   -- PENDING_PAYMENT, PAID, CANCELLED
    total                    NUMERIC(12,2) NOT NULL,   -- USD, 0 for a free course
    payment_id               UUID,
    instructor_share_percent INT,                       -- saved when the order is paid
    paid_at                  TIMESTAMPTZ,
    cancelled_at             TIMESTAMPTZ,
    created_at               TIMESTAMPTZ   NOT NULL,
    updated_at               TIMESTAMPTZ   NOT NULL
);

CREATE INDEX idx_orders_user ON orders (user_id, created_at DESC);
CREATE INDEX idx_orders_status ON orders (status, created_at DESC);

CREATE TABLE order_items (
    id                UUID          PRIMARY KEY,
    order_id          UUID          NOT NULL REFERENCES orders (id),
    course_id         UUID          NOT NULL,
    course_title      VARCHAR(255)  NOT NULL,           -- saved at checkout
    instructor_id     UUID          NOT NULL,
    price             NUMERIC(12,2) NOT NULL,           -- saved at checkout
    instructor_earning NUMERIC(12,2) NOT NULL DEFAULT 0 -- saved when the order is paid
);

CREATE INDEX idx_order_items_order ON order_items (order_id);
CREATE INDEX idx_order_items_instructor ON order_items (instructor_id);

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
