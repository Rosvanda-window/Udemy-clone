---
paths: Udemy-backend/**/event/**
---
# Events (RabbitMQ)
- Exchange `elearning.events` (topic). Routing keys and payloads must match the events table in `docs/phase1-scope.md` exactly; event classes live in `libs/common-lib`.
- Every event has `eventId` (UUID) and `occurredAt` (Instant).
- Publish through the outbox: save an `outbox_events` row in the same transaction as the change; a scheduled job publishes it. Business code never calls the RabbitMQ template directly.
- Consumers: one queue per service per routing key, with a dead-letter queue; idempotent via a `processed_events` table (skip a known `eventId`).
- Integration-test every consumer with Testcontainers RabbitMQ, including a duplicate delivery.
