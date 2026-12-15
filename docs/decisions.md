# Decisions log

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12-09 | Spring Boot microservices + JPA/Flyway | Learning goal; matches report section 8 |
| 2026-12-09 | Next.js + shadcn/ui frontend | Known stack; teacher's MVVM slides |
| 2026-12-09 | Mux for video, MinIO (S3 API) for images | No custom transcoding; S3 API keeps the code deploy-ready |
| 2026-12-09 | Bakong KHQR for payment | Local payment method in Cambodia |
| 2026-12-09 | Knock for notifications, Keycloak for auth | Use proven services instead of custom code |
| 2026-12-09 | Run locally only for Phase 1; deploy later | No server yet; deployment will be learned as a separate step |
| 2026-12-09 | Plan in Traycer (Epic Mode), one ticket at a time | Solo developer; keeps agents on scope |
| 2026-12-09 | Gradle multi-module (Groovy DSL), base package `com.elearning`, feature-first packages | Matches WebBlock backend tooling; neutral names avoid a big rename at rebrand time |
| 2026-12-09 | Frontend follows the WebBlock web UI structure (server-first: service.ts / actions.ts / api.ts) | Proven structure from WebBlock; no TanStack Query or React Hook Form |
| 2026-12-09 | Backend errors are ProblemDetail + `code` + `fieldErrors` | Lets the frontend map errors to form fields like WebBlock |
| 2026-12-09 | Udemy name and logo for local development only, kept in one place | Rebrand in one step before any deployment; repo stays private until then |
| 2026-12-09 | One repo, folders `Udemy-backend/` and `Udemy-frontend/`; one `.claude/` at the root; layered AGENTS.md/CLAUDE.md | Traycer works on the whole repo; agents load only the rules for the area they touch |
| 2026-12-09 | Hooks in Node.js (guard secrets, committed migrations, destructive commands; format frontend) | Runs the same on Windows and other systems; silent on success to save tokens |
| 2026-12-10 | No coupons in the project | Simpler scope; the dashboard no longer needs coupon usage |
| 2026-12-10 | USD only; desktop web only (min width 1280px) | Fewer edge cases; layouts copy Udemy's desktop pages |
| 2026-12-10 | Instructor earns a flat 37% (`INSTRUCTOR_SHARE_PERCENT`) | Without coupons the 97% case no longer exists; one config value, easy to change |
| 2026-12-10 | Free courses: price 0, **Enroll now** creates a `PAID` order with no payment | A free course must not need a KHQR code |
| 2026-12-10 | Events go through an outbox table; services call each other on `/internal/**` with `X-Internal-Key` | A crash cannot lose `payment.completed`; internal APIs are never exposed by the gateway |
| 2026-12-10 | `motion` library for UI animation; rules in `docs/ui-spec.md` | Smoother UI from one set of presets, with reduced-motion support |
| 2026-12-10 | Admin pages are functional only until the owner supplies a style reference | The owner will provide the reference later |
| 2026-12-10 | Claude coordinates parallel agents; they share state through `docs/handoff/` and `docs/progress.md` (replaces Traycer) | Owner's choice; agents cannot read each other's sessions, so files carry the state |
| 2026-12-14 | Brand is **Rean**: own name, logo, red theme, fonts and cover art (replaces the Udemy name and logo, and the Udemy visual style) | The site must not look like another company's product. Layouts follow `docs/ui-spec.md`. Root `AGENTS.md` still has the old brand row; update it |
| 2026-12-14 | `AUTH_MODE=mock` gives local login and sign-up with test accounts; any other value uses Keycloak | Build and test the UI before Keycloak is running. Never deploy with `mock` |
| 2026-12-14 | UI is English only | Owner's choice |
| 2026-12-14 | The frontend has a mock backend (`src/mocks/db.ts`, `src/mocks/backend/`) that follows the business rules and is reset on restart | Whole flows can be tried before the services exist; only `features/*/api.ts` changes when they do |
| 2026-12-14 | `@dnd-kit` for curriculum drag and drop; `pdf-lib` for the mock certificate | Accessible reordering; a real PDF to download before learning-service exists |
| 2026-12-14 | Home page: category links under the header, and category tabs instead of one row per category | Owner asked for a more familiar course-site layout; the page is much shorter |
| 2026-12-14 | Admin accounts don't buy, learn or teach, and start at `/admin` after login | Keeps approval separate from teaching and sales data clean; owner agreed |
| 2026-12-14 | Docker Compose setup moved from `infra/` into `Udemy-backend/`; MinIO is in the `storage` profile | Owner keeps it with the backend; MinIO images were withdrawn |
