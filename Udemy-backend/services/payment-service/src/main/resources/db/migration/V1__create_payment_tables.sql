-- payment_db: payments and the outbox.

CREATE TABLE payments (
    id           UUID          PRIMARY KEY,
    order_id     UUID          NOT NULL UNIQUE,            -- one payment per order
    order_number VARCHAR(25)   NOT NULL,                   -- KHQR bill number
    user_id      UUID          NOT NULL,                   -- the buyer: only they can read the payment
    amount       NUMERIC(12,2) NOT NULL CHECK (amount > 0), -- USD
    qr           TEXT          NOT NULL,                   -- the KHQR text the frontend draws
    md5          VARCHAR(32)   NOT NULL UNIQUE,            -- MD5 of qr: how Bakong finds the payment
    status       VARCHAR(20)   NOT NULL,                   -- PENDING, PAID, EXPIRED
    expires_at   TIMESTAMPTZ   NOT NULL,
    paid_at      TIMESTAMPTZ,
    bakong_hash  VARCHAR(100),                             -- the transaction hash Bakong gives when it is paid
    created_at   TIMESTAMPTZ   NOT NULL,
    updated_at   TIMESTAMPTZ   NOT NULL
);

CREATE INDEX idx_payments_pending ON payments (created_at) WHERE status = 'PENDING';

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
