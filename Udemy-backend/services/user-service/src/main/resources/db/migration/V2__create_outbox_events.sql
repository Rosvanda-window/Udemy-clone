-- Events wait here until the scheduled job sends them to RabbitMQ (outbox pattern).
-- The table shape comes from OutboxEvent in common-lib.
CREATE TABLE outbox_events (
    id          UUID         PRIMARY KEY,
    routing_key VARCHAR(100) NOT NULL,
    payload     TEXT         NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL,
    updated_at  TIMESTAMPTZ  NOT NULL,
    sent_at     TIMESTAMPTZ
);

CREATE INDEX idx_outbox_events_unsent ON outbox_events (created_at) WHERE sent_at IS NULL;
