# Phase 1 Scope

This document is the source of truth for what Phase 1 includes. Anything not listed here is out of scope.

## Roles

- **Guest:** browse and search the catalog, view course detail and free previews.
- **Learner:** everything a guest can do, plus wishlist, cart, checkout, learning, reviews, and applying to become an instructor.
- **Instructor:** everything a learner can do, plus creating courses (paid or free) and viewing the instructor dashboard.
- **Admin:** list users, manage categories, view orders; approve or reject instructors and courses. An admin account does not buy, learn or teach (the backend must refuse these too); that person uses a separate account.

## Features by module

| # | Module | Features | Service |
| --- | --- | --- | --- |
| 1 | Auth & accounts | Register/login (Keycloak), profile view/edit, avatar upload, apply to become instructor, admin approves/rejects (role added in Keycloak) | user-service |
| 2 | Course management | Create/edit course (title, subtitle, description, category, level, language, what you'll learn, requirements, price in USD or free, thumbnail; a unique `slug` is generated from the title), sections and lectures (video via Mux or text article), reorder, mark lecture as free preview, submit for review, publish/unpublish | course-service |
| 3 | Catalog | Keyword search, filter (category, level, price range, rating, language), sort (newest, rating, price), course detail page with curriculum, instructor info, rating summary, free preview playback | course-service |
| 4 | Wishlist | Add/remove, list (the Wishlist tab in My Learning), move to cart | order-service |
| 5 | Cart & checkout | Add/remove (paid courses only), cannot add an owned course or your own course, checkout, order history; free courses enrol directly with **Enroll now** | order-service |
| 6 | Bakong payment | Generate KHQR (USD), show QR with countdown, automatic confirmation, expiry | payment-service |
| 7 | Learning | My Learning list, course player, mark lecture complete, progress %, certificate PDF at 100% | learning-service |
| 8 | Reviews | Rating 1–5 + text, only enrolled learners, one review per learner per course (editable) | learning-service |
| 9 | Instructor dashboard | Total students, sales per course, sales over time (chart), earnings (rule below) | order-service (+ course-service for titles) |
| 10 | Notifications | Welcome, instructor approved, course approved, payment receipt, certificate ready | notification-service + Knock |
| 11 | Admin | Users list (view only), categories CRUD, all orders, instructor-application queue, course-review queue, dashboard (blocked until the style reference arrives) | user-, course-, order-service |

## Demo flow (Playwright end-to-end test; Phase 1 is done when this passes locally)

1. Instructor applies; admin approves; instructor gets an email.
2. Instructor creates a course with 3 lectures (one free preview), uploads video, submits; admin approves; course appears in the catalog.
3. Learner searches, watches the free preview, adds the course to the wishlist, then moves it to the cart.
4. Learner checks out and pays with Bakong KHQR (USD); order becomes `PAID`; receipt email arrives.
5. Learner watches all 3 lectures; progress reaches 100%; certificate PDF downloads; certificate email arrives.
6. Learner leaves a 5-star review; the course rating updates.
7. Instructor dashboard shows 1 student and earnings at 37% of the price.
8. Free course: the learner clicks **Enroll now** and finds it in My Learning without paying.
9. Admin sees the orders.

## Business rules

**Pricing**
- Currency is USD only. Amounts are `NUMERIC(12,2)` and rounded half-up to 2 decimals.
- A course is free when its price is 0: the instructor switches **Free course** on or sets the price to 0. Any other price must be greater than 0.
- Free courses cannot go in the cart. **Enroll now** creates an order with total 0 and status `PAID` straight away (no payment, no KHQR) and publishes `order.paid`.
- The price is snapshotted on the order item when the order is created. The order also keeps the buyer's email and name (from the JWT) so receipts need no extra lookup.
- The cart holds paid courses only. An instructor cannot buy their own course.

**Instructor earnings**
- The instructor earns a flat share of the net price (the price snapshotted on the order item). The share is **37%**, kept in one configuration value (`INSTRUCTOR_SHARE_PERCENT`, default `37`).
- The research report's 97% rate belongs to sales made with the instructor's own coupon. Coupons are not part of this project, so that rate is not used here.
- `instructorShare` and `instructorEarning` (rounded half-up to 2 decimals) are stored on the order item when the payment completes (snapshot, never recalculated). A free order earns 0.

**Order states:** `PENDING_PAYMENT` → `PAID` | `CANCELLED` (payment expired, or payment-service did not answer at checkout). A free order is created as `PAID`. The cart is kept when an order is cancelled.

**Payment states:** `PENDING` → `PAID` | `EXPIRED`. A wrong paid amount keeps the payment `PENDING` (logged) until it expires. If a payment is both paid and expired in the same check, `PAID` wins (ask Bakong first). Order number format: `ORD-yyyyMMdd-NNNNNN` (must fit the KHQR bill-number length limit; confirm in T4.3).

**Course states:** `DRAFT` → `IN_REVIEW` → `PUBLISHED` | `REJECTED` (with a reason). A rejected course can be edited and resubmitted. The instructor can switch `PUBLISHED` ↔ `UNPUBLISHED` without a new review. Edits to a published course go live at once. Only `PUBLISHED` courses appear in the catalog.

**Lecture states:** `UPLOADING` → `PROCESSING` → `READY` | `ERROR` (driven by the Mux webhooks). An article lecture is `READY` as soon as it is saved. A course can be submitted only with at least one `READY` lecture.

## Bakong KHQR flow

1. order-service creates an order (`PENDING_PAYMENT`) and asks payment-service to create a payment. If payment-service does not answer within the timeout, the order becomes `CANCELLED` and the API returns 503 `PAYMENT_UNAVAILABLE`.
2. payment-service generates a KHQR with the NBC Java SDK: Bakong account ID, merchant name, amount in USD, bill number = order number. It stores the QR string, its **MD5**, the amount, and `expiresAt` (now + 10 minutes).
3. The frontend displays the QR (`qrcode.react`) with a countdown and polls the payment status every 3 seconds (`usePolling` → `GET /api/v1/payments/{id}`).
4. A scheduled job in payment-service checks all `PENDING` payments with Bakong's bulk check-by-MD5 endpoint (max 50 per call) every 5 seconds.
5. When paid and the paid amount equals the expected amount → mark `PAID` → publish `payment.completed`. When expired → mark `EXPIRED` → publish `payment.expired`.
6. Processing is idempotent by MD5 (unique constraint).
7. Config from environment: `BAKONG_API_BASE_URL`, `BAKONG_TOKEN`, `BAKONG_ACCOUNT_ID`, `BAKONG_MERCHANT_NAME`. The token is an environment variable: when Bakong answers 401, log a clear error; replacing the value and restarting is enough.
8. The frontend never decides that a payment succeeded; only payment-service does.

## Mux video flow

1. Instructor requests an upload → course-service creates a Mux direct upload (signed playback policy) and returns the upload URL.
2. The browser uploads the file directly to Mux with `@mux/upchunk`.
3. Mux calls `POST /api/v1/webhooks/mux` → verify signature → on `video.asset.ready` store `assetId`, `playbackId`, and `duration`, and set the lecture to `READY` (`video.asset.errored` → `ERROR`).
4. Playback: course-service issues a short-lived signed playback token only if the lecture is a free preview **or** learning-service confirms an enrollment.
5. Config: `MUX_TOKEN_ID`, `MUX_TOKEN_SECRET`, `MUX_WEBHOOK_SECRET`, `MUX_SIGNING_KEY_ID`, `MUX_SIGNING_KEY_PRIVATE`.

## Images and PDFs (S3 API)

- Buckets/prefixes: `thumbnails/`, `avatars/`, `certificates/`.
- Uploads go through presigned PUT URLs; downloads of private files use presigned GET URLs.
- The database stores only the object key.

## Gateway and internal calls

- Public routes (no token): the catalog (list, search, course detail), the course reviews list, `POST /api/v1/webhooks/mux` (signature checked), and `GET /api/v1/lectures/{id}/playback` (token optional: a free preview needs no login; any other lecture needs a valid token and an enrollment). Everything else needs a JWT.
- Service-to-service calls use `/internal/**` endpoints. The gateway never routes `/internal/**`; callers send the `X-Internal-Key` header (environment variable `INTERNAL_API_KEY`).
- course-service stores `instructorName` when a course is created and asks user-service (`/internal`) for the instructor's headline, bio and avatar when it builds the course page (name only if user-service is down). The student count is kept in course-service from `enrollment.created`.

## Events (RabbitMQ topic exchange `elearning.events`)

Every event has `eventId` (UUID), `occurredAt` (Instant), and the fields below.

Events are never published directly: the change and an `outbox_events` row are saved in the same database transaction, and a scheduled job publishes the row. A crash therefore cannot lose an event such as `payment.completed`.

| Routing key | Publisher | Consumers | Payload |
| --- | --- | --- | --- |
| `user.registered` | user-service | notification | userId, email, name |
| `instructor.approved` | user-service | notification | userId, email, name |
| `course.approved` | course-service | notification | courseId, instructorId, title |
| `payment.completed` | payment-service | order | paymentId, orderId, amount, paidAt, bakongHash |
| `payment.expired` | payment-service | order | paymentId, orderId |
| `order.paid` | order-service | learning, notification | orderId, orderNumber, userId, email, name, total, items[courseId, courseTitle, instructorId, price] |
| `order.cancelled` | order-service | notification | orderId, userId |
| `enrollment.created` | learning-service | course | courseId, userId |
| `course.completed` | learning-service | notification | userId, email, courseId, courseTitle, certificateKey |
| `review.created` / `review.updated` | learning-service | course | courseId, rating, previousRating (on update) |

## Out of scope for Phase 1

Q&A, notes, quizzes, coding exercises, refunds, subscriptions (Personal Plan), recommendations, AI assistant, Redis caching, WebSocket push, deployment to a server (planned as the next step), Kubernetes, mobile app and mobile layout (desktop web only), coupons and discounts, Khmer riel (KHR).
