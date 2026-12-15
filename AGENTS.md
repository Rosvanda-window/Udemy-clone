# E-learning Marketplace (Udemy-style) — shared rules

University e-commerce project, solo developer. Instructors sell courses; learners buy them (Bakong KHQR) and watch them.
Built by coding agents ticket by ticket; several can run in parallel on different services. A coordinator keeps `docs/progress.md`.

- Backend rules: `Udemy-backend/AGENTS.md` · Frontend rules: `Udemy-frontend/AGENTS.md`
- Scope and business rules: `docs/phase1-scope.md` · Tickets: `docs/tickets.md` · Page layouts: `docs/ui-spec.md` · API contracts: `docs/api/`

## Locked decisions (ask before changing)

| Area | Decision |
| --- | --- |
| Backend | Java 21, Spring Boot microservices, Gradle multi-module (Groovy DSL), JPA + Flyway, base package `com.elearning` |
| Frontend | Next.js (App Router) + TypeScript, WebBlock web UI structure, shadcn/ui + Tailwind |
| Auth | Keycloak (realm `elearning`; roles `LEARNER`, `INSTRUCTOR`, `ADMIN`) |
| Integrations | Mux (video) · MinIO/S3 API (images, PDFs) · Bakong KHQR (payment) · Knock (notifications) |
| Data / messaging | PostgreSQL, one database per service · RabbitMQ topic exchange `elearning.events` |
| Brand | Udemy name/logo for local development only; lives only in `Udemy-frontend/src/config/brand.ts`, `public/brand/`, theme variables. Never in packages, modules, DB or realm names. |
| Hosting | Local only for now (Docker Compose infra). Code must stay deploy-ready. |
| Scope | USD only · no coupons · desktop web only (min width 1280px) · free courses allowed (price 0) · instructor earns a flat 37% |
| UI motion | `motion` library; presets in `Udemy-frontend/src/lib/motion.ts`; rules in `docs/ui-spec.md` → Motion |

## Services

| Service | Port | DB | Owns |
| --- | --- | --- | --- |
| api-gateway | 8080 | — | Routing, JWT check, CORS |
| discovery-server | 8761 | — | Eureka |
| user-service | 8081 | user_db | Profiles, instructor applications |
| course-service | 8082 | course_db | Categories, courses, curriculum, media, search, approval |
| order-service | 8083 | order_db | Cart, wishlist, orders (incl. free enrolment orders), earnings |
| payment-service | 8084 | payment_db | Bakong KHQR, payment status |
| learning-service | 8085 | learning_db | Enrollments, progress, certificates, reviews |
| notification-service | 8086 | notification_db | Events → Knock (DB holds only `processed_events`) |
| frontend | 3000 | — | Next.js |

Infra: postgres 5432 · rabbitmq 5672/15672 · keycloak 8180 · minio 9000/9001.

## Cross-cutting rules

- A service never touches another service's database: Feign for "need an answer now", events for "something happened".
- Every external or cross-service call has a timeout and a circuit breaker (Resilience4j).
- Events are defined in `docs/phase1-scope.md`; consumers are idempotent and have a dead-letter queue.
- Events go through an `outbox_events` table (saved with the change, published by a scheduled job). Services call each other on `/internal/**` with the `X-Internal-Key` header; the gateway never routes `/internal/**`.
- Errors are `ProblemDetail` + `code` + `fieldErrors` (the frontend maps them to form fields).
- Nothing hardcoded: URLs, keys and secrets come from environment variables; `.env.example` lists them; `.env` is never read or committed.
- Flyway owns every schema; never edit a migration that is already committed — add a new one.
- Never call real external APIs in automated tests (use WireMock).

## Debugging protocol (always)

1. Evidence over assumption — no fix before the exact failure point is proven.
2. Reproduce first — exact steps, logs, or failing test.
3. State a hypothesis about the mechanism before writing a fix.
4. Eliminate suspects one at a time (service, config, data, dependency).
5. Conclude only from stack traces, errors, or exact outputs; include that evidence in the report.

## Working efficiently (keep context small)

- Read only your ticket: `grep -n "^\*\*T2.1" docs/tickets.md`, then read that range — not the whole file. Also read `docs/handoff/T<id>.md` for each ticket yours depends on (`docs/progress.md` lists them), and nothing else from other agents.
- Locate with Grep/Glob before opening files; read large files in ranges; don't re-read a file you just wrote.
- Run only the affected module's checks and show only what matters (e.g. `--console=plain -q`, `| tail -n 40`).
- Quote the relevant lines of a log or stack trace, never the whole output.
- Use the project skills for procedures (`start-ticket`, `backend-feature`, `frontend-feature`, `api-contract`, `debug-issue`, `finish-ticket`).
- Final report: files changed · commands + results · open points. No long summaries.

## Parallel work (several agents)

- One agent owns one ticket and the folders that ticket names. Don't edit another agent's service or files.
- Shared contracts (`docs/api/`, event classes in `libs/common-lib`, `docs/phase1-scope.md`) change only through the coordinator. If you need a change, put it under "Open" in your handoff note.
- When done, write `docs/handoff/T<id>.md` (about 15 lines; template in the `finish-ticket` skill). Don't edit `docs/progress.md`: the coordinator does.

## Definition of done (per ticket)

Acceptance criteria met · tests pass · migration added if the schema changed · works through the gateway with local infra · `docs/api/`, `api-status/` and `.env.example` updated if affected · no secrets · nothing outside the ticket's scope · handoff note written in `docs/handoff/` · commit message starts with the ticket ID (e.g. `T2.1: …`).
