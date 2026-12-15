-- notification_db has one table: the events we already handled, so one event never sends two emails.
-- (Shape from ProcessedEvent in common-lib.)
CREATE TABLE processed_events (
    event_id     UUID         PRIMARY KEY,
    routing_key  VARCHAR(100) NOT NULL,
    processed_at TIMESTAMPTZ  NOT NULL,
    created_at   TIMESTAMPTZ  NOT NULL,
    updated_at   TIMESTAMPTZ  NOT NULL
);
