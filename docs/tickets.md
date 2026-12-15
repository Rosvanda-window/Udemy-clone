# Phase 1 Tickets

Work through the tickets in order. Each milestone ends with something you can run and click through locally.
Tickets can run in parallel when they touch different services and do not depend on each other (`docs/progress.md` shows who depends on whom). Each agent writes `docs/handoff/T<id>.md` when it finishes (see the `finish-ticket` skill).
Rules: root `AGENTS.md` plus `Udemy-backend/AGENTS.md` or `Udemy-frontend/AGENTS.md`. Scope and business rules: `docs/phase1-scope.md`.

Placeholders called "stub" are temporary and are replaced by a later ticket (noted where it happens).

---

## M0 — Foundation

**T0.1 Backend skeleton (Gradle multi-module, Groovy DSL)**
- `settings.gradle` including every module, root `build.gradle`, Gradle wrapper, `gradle/libs.versions.toml` (Spring Boot, Spring Cloud BOM, MapStruct, Testcontainers, springdoc, Resilience4j, AWS SDK, Bakong SDK).
- `buildSrc` convention plugins: `elearning.java-conventions`, `elearning.library-conventions`, `elearning.spring-service-conventions`.
- Empty modules for every service and platform app (package `com.elearning.<service>`, feature-first layout from `Udemy-backend/AGENTS.md`).
- `libs/common-lib`: base event class (`eventId`, `occurredAt`), all Phase 1 event classes from the scope doc, shared `ProblemDetail` handler with `code` + `fieldErrors`, paginated response type, outbox support (`OutboxEvent` entity, repository and a scheduled publisher; each service adds an `outbox_events` table in its first migration), a `processed_events` helper, shared JWT resource-server config that maps Keycloak realm roles to Spring authorities.
- Modules have no database or RabbitMQ dependency yet; each adds its own in its first ticket.
- AC: `./gradlew build` passes from `Udemy-backend/`; every module starts with `bootRun` and reports `/actuator/health` UP.

**T0.2 Local infrastructure**
- `Udemy-backend/docker-compose.yml` with pinned versions: Postgres (init script creates `user_db`, `course_db`, `order_db`, `payment_db`, `learning_db`, `notification_db`, `keycloak_db`), RabbitMQ with management UI, Keycloak importing `Udemy-backend/keycloak/realm-export.json`, MinIO with buckets created on startup.
- Realm `elearning`: roles `LEARNER`/`INSTRUCTOR`/`ADMIN`, default role `LEARNER`, public client `elearning-frontend` (PKCE, redirect `http://localhost:3000/*`), a confidential client `user-service-admin` (service account that may manage users and role mappings; used by T1.2), one seeded admin user.
- `.env.example` with every variable.
- AC: `docker compose up` → all containers healthy; can log in to Keycloak realm `elearning` as the seeded admin.

**T0.3 Discovery and gateway**
- `discovery-server` (Eureka) and `api-gateway` (Spring Cloud Gateway) with routes for every service (`/api/v1/users/**` → user-service, etc.), JWT validation, CORS for `http://localhost:3000`.
- Public routes (no token): catalog, course reviews list, `POST /api/v1/webhooks/mux`, `GET /api/v1/lectures/{id}/playback` (the service decides). `/internal/**` is never routed. Add a shared `InternalApiKeyFilter` to common-lib (checks `X-Internal-Key` against `INTERNAL_API_KEY` on `/internal/**`, auto-configured) so services can expose internal endpoints without a JWT.
- AC: gateway health is UP; a protected route returns 401 without a token; `/internal/**` is not reachable through the gateway.

**T0.4 Frontend skeleton**
- `Udemy-frontend/` already has the folder skeleton: scaffold Next.js in a temporary folder and move the generated files in, keeping existing folders and files.
- Next.js + TypeScript strict, Tailwind, shadcn/ui, Auth.js with Keycloak, and the WebBlock-style structure from `Udemy-frontend/AGENTS.md` (route groups, `features/`, `lib/`, `mocks/`, `api-status/`, `proxy.ts`).
- Shared `lib/`: server-side API client that attaches the access token and turns `ProblemDetail` into `ApiError`; `ActionResult`; validation helpers; `table-query` for URL search params; formatting helpers. `hooks/usePolling`.
- `config/brand.ts` + `public/brand/` + theme variables in `globals.css` (brand in one place).
- Layout: header and footer as in `docs/ui-spec.md`.
- Motion: `npm install motion`; `lib/motion.ts` (durations, springs, variants); `components/common/motion/` (`FadeIn`, `Stagger`, `StaggerItem`); `<MotionConfig reducedMotion="user">` in the root providers; enter-only page transition in `app/template.tsx`. Rules: `docs/ui-spec.md` → Motion.
- Desktop only: minimum supported width 1280px, no mobile breakpoints.
- AC: user can register and log in through Keycloak and see their name in the navbar; logout works.

## M1 — Accounts

**T1.1 user-service: profile**
- `GET /api/v1/users/me` creates the profile on first call (from JWT claims) and returns it; publishes `user.registered` once.
- `PUT /api/v1/users/me` (name, headline, bio); avatar upload via S3 presigned PUT.
- AC: integration tests with Testcontainers; profile created exactly once.

**T1.2 user-service: instructor applications**
- Learner submits an application (headline, expertise, sample link). Admin lists pending, approves or rejects with a reason.
- On approve: add `INSTRUCTOR` role through the Keycloak Admin API; publish `instructor.approved`.
- AC: only `ADMIN` can approve; duplicate pending applications are rejected.

**T1.3 Frontend: accounts**
- Profile page, "Become an instructor" page with status, admin page with the application queue.
- AC: full flow works in the browser; after approval and re-login, the user sees the instructor menu.

## M2 — Course studio

**T2.1 course-service: courses and curriculum**
- Categories CRUD (admin). Course CRUD for the owning instructor (status `DRAFT`). Sections and lectures CRUD with reorder; lecture type `VIDEO` or `ARTICLE`; `freePreview` flag.
- Course fields: title, subtitle, description, category, level, language, `learningPoints` (list), `requirements` (list), price in USD (0 = free; the **Free course** switch sets it to 0), thumbnail, a unique `slug` generated from the title (never changes), and an `instructorName` snapshot. Lecture states `UPLOADING` → `PROCESSING` → `READY` | `ERROR`; an article lecture is `READY` when saved.
- AC: an instructor cannot edit another instructor's course.

**T2.2 course-service: Mux video**
- Endpoint to create a Mux direct upload (signed playback policy) for a lecture.
- `POST /api/v1/webhooks/mux` (public, signature verified): on `video.asset.ready` store `assetId`, `playbackId`, `duration`; lecture status `READY`; on `video.asset.errored` status `ERROR`.
- Mux client behind an interface; WireMock tests.
- AC: uploading a real video locally (with a tunnel) ends with the lecture `READY`.

**T2.3 course-service: thumbnails and approval**
- Thumbnail upload via S3 presigned PUT.
- Submit for review (requires: title, description, a price (0 = free), thumbnail, at least one `READY` lecture) → `IN_REVIEW`. Admin approves → `PUBLISHED` and publishes `course.approved`; or rejects with a reason → `REJECTED` (the instructor can edit and resubmit). The instructor can unpublish (`UNPUBLISHED`) and republish without a new review; edits to a published course go live at once.
- AC: submission validation errors are clear; only `ADMIN` approves; rejected and unpublished courses never appear in the catalog.

**T2.4 Frontend: instructor studio and admin review**
- Instructor: my courses list, course form, curriculum builder (drag to reorder), video upload with `@mux/upchunk` and progress, submit for review.
- Admin: course review queue with approve/reject.
- The course form has the **Free course** switch. Admin pages are functional only (plain shadcn) until the admin style reference arrives. For drag-to-reorder use a dedicated library (proposal: `@dnd-kit`), not Motion's `Reorder`.
- AC: the demo-flow steps 1–2 work in the browser (the emails arrive only after T6.1).

## M3 — Catalog

**T3.1 course-service: public catalog**
- Public endpoints (no login): search by keyword, filters (category, level, price: free / paid / range, rating, language), sort (newest, rating, price), pagination. Course detail by `slug` with curriculum, instructor info (name stored on the course; headline, bio and avatar from user-service through an `/internal` call), rating summary and student count. Only `PUBLISHED` courses.
- AC: filters combine correctly; unpublished courses never appear.

**T3.2 course-service: playback tokens**
- `GET /api/v1/lectures/{id}/playback` returns a short-lived signed Mux token if the lecture is a free preview (no login needed), or if the user is enrolled.
- Enrollment check is a Feign call to learning-service. **Stub** returns `false` until T5.1.
- AC: non-preview lectures are refused for non-enrolled users.

**T3.3 order-service: wishlist**
- Add, remove, list. Course titles/prices come from course-service via Feign.
- AC: duplicates ignored.

**T3.4 Frontend: catalog**
- Home page (newest and top-rated rows), search results page with filters and sort, course detail page with preview player (Mux Player), a wishlist heart button, and the **My Learning** page with its **Wishlist** tab (T5.5 adds the **All courses** tab); free courses show **Enroll now** instead of Add to cart.
- AC: demo-flow step 3 (up to the wishlist) works.

## M4 — Checkout and Bakong

**T4.1 order-service: cart**
- Cart add/remove/list, paid courses only. Reject free courses (they use **Enroll now**), courses already owned (internal call to learning-service, **stub** until T5.1), the instructor's own course, and courses already in the cart. Titles and prices come from course-service (internal call).
- AC: unit tests for every cart rule above.

**T4.2 order-service: orders**
- Checkout creates an order from the cart with price snapshots, the buyer's email and name (from the JWT), an order number `ORD-yyyyMMdd-NNNNNN`, and status `PENDING_PAYMENT`, then asks payment-service to create a payment through a **stub** payment client (replaced in T4.3). If payment-service does not answer within the timeout, the order becomes `CANCELLED` and the API returns 503 `PAYMENT_UNAVAILABLE`. Order history and order detail.
- Free courses: `POST /api/v1/orders/free` (**Enroll now**) creates an order with total 0 as `PAID` and publishes `order.paid` (through the outbox); no payment is made.
- AC: totals are correct; the cart is cleared only after payment; a free course creates a `PAID` order without a payment.

**T4.3 payment-service: Bakong KHQR**
- Generate KHQR with the NBC Java SDK; store QR string, MD5 (unique), amount (USD), `expiresAt` (10 minutes).
- `GET /api/v1/payments/{id}` for status. Scheduled job: bulk check-by-MD5 every 5 seconds; on paid with matching amount → `PAID` + `payment.completed`; on expiry → `EXPIRED` + `payment.expired`.
- Bakong client behind an interface; WireMock tests for paid, unpaid, expired, wrong amount, and duplicate checks.
- AC: processing is idempotent; a wrong amount stays `PENDING`; `PAID` wins over `EXPIRED` in the same check; the T4.2 stub payment client is replaced by the real one; token and URLs come from environment variables.

**T4.4 order-service: payment events and earnings**
- Consume `payment.completed` → order `PAID`, compute and snapshot `instructorShare` (flat `INSTRUCTOR_SHARE_PERCENT`, default 37) and `instructorEarning`, clear the cart, publish `order.paid` (through the outbox).
- Consume `payment.expired` → `CANCELLED`, publish `order.cancelled`.
- AC: idempotent consumers; unit tests for the earning calculation and its rounding (including a free order).

**T4.5 Frontend: cart and payment**
- Cart page, checkout, KHQR payment page (`qrcode.react`, amount in USD, countdown, status polling every 3 seconds with `usePolling`, success screen, expired screen with **Back to cart**), order history. Free courses use **Enroll now** on the course page.
- AC: a real Bakong payment of a small amount completes the order (demo-flow step 4; the receipt email arrives after T6.1).

## M5 — Learning

**T5.1 learning-service: enrollments**
- Consume `order.paid` → one enrollment per item, then publish `enrollment.created` (outbox). Endpoint to check enrollment (replace the stubs from T3.2 and T4.1 with real Feign calls).
- course-service consumes `enrollment.created` to keep each course's `studentCount`.
- AC: idempotent; stubs removed.

**T5.2 learning-service: progress**
- Mark lecture complete/incomplete, progress % per course, last-watched lecture, My Learning list.
- AC: progress is correct after curriculum changes (deleted lectures ignored).

**T5.3 learning-service: certificates**
- At 100% progress: generate a PDF with OpenHTMLtoPDF (learner name, course title, instructor, date, certificate ID), store in S3, publish `course.completed`. Download via presigned GET.
- AC: generated once per learner per course.

**T5.4 learning-service: reviews**
- Create/edit one review per enrolled learner per course; list reviews for a course (public). Publish `review.created` / `review.updated`; course-service consumes them to update the rating summary.
- AC: non-enrolled users are rejected; the average stays correct after edits.

**T5.5 Frontend: learning**
- My Learning page with progress bars; course player (lecture sidebar, Mux Player with signed token, article view, mark complete, next/previous); certificate download; review form on the course page.
- AC: demo-flow steps 5, 6 and 8 work (the certificate email arrives after T6.1). The My Learning page gets its **All courses** tab (the **Wishlist** tab exists since T3.4).

## M6 — Notifications and dashboards

**T6.1 notification-service: Knock**
- Consume `user.registered`, `instructor.approved`, `course.approved`, `order.paid`, `order.cancelled`, `course.completed` → trigger the matching Knock workflow (development environment). Knock client behind an interface; WireMock tests.
- A Flyway migration creates `notification_db.processed_events` (the only table).
- AC: idempotent; every event consumed here produces an email in Knock's development environment (this is where the emails promised by T2.4, T4.5 and T5.5 are checked).

**T6.2 Instructor dashboard**
- order-service endpoints: total students, sales per course, sales over time (last 30 days), earnings totals. Frontend dashboard with Recharts.
- AC: demo-flow step 7 shows earnings at 37% of the price.

**T6.3 Admin pages**
- Users list (view only, from user-service), categories management, all orders with filters. Functional only (plain shadcn) until the admin style reference arrives.
- AC: demo-flow step 9 works.

**T6.4 Admin dashboard (blocked: waiting for the admin style reference)**
- Do not start until the owner provides the reference style. The content (for example totals of users, courses, orders and revenue) is decided together with the reference.
- AC: written when the reference arrives.

## M7 — Demo-ready

**T7.1 Seed data and end-to-end test**
- Seed script: categories, one instructor, two published courses. The seed also gives one lecture with `READY` status and a fixed Mux playback id, so the test needs no real upload. Playwright test (viewport 1440×900) for the full demo flow (Bakong and Mux mocked in the test environment).
- AC: the Playwright test passes locally.

**T7.2 Deploy-ready packaging**
- Dockerfile for every service (built from the Gradle modules) and the frontend; a compose profile that runs the whole stack in containers.
- AC: `docker compose --profile full up` runs the complete app locally with no IDE.
