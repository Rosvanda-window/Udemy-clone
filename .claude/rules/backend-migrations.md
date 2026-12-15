---
paths: Udemy-backend/**/db/migration/**
---
# Flyway migrations
- Name: `V<n>__<snake_case_description>.sql`, `<n>` = next number in this service. One concern per file.
- Committed migrations are immutable (a hook blocks edits). Fix mistakes with a new migration.
- Tables and columns in `snake_case`; primary keys `id UUID`; money `NUMERIC(12,2)` (USD only, no currency column); times `TIMESTAMPTZ`.
- Every table: `created_at`, `updated_at`; add `version BIGINT` where the entity uses `@Version`.
- Add indexes for foreign keys and for columns used in filters/sorts. Unique constraints enforce business rules (e.g. one review per learner per course, unique payment MD5).
- Services that publish events have an `outbox_events` table; services with consumers have `processed_events`.
- Never reference another service's tables.
