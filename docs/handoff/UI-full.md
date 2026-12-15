# UI-full — every screen in ui-spec.md, on a mock backend (2026-12-14)

Done:       Learner: cart, checkout, KHQR payment page, purchase history, My Learning + Wishlist, course player,
            certificate PDF, reviews, profile, become instructor, notification list.
            Instructor: courses, new course, editor (Basics, Curriculum, Pricing, Submit), performance.
            Admin: instructor applications, course reviews, categories, users, orders.
Mocked:     All data. `src/mocks/db.ts` (memory) + `src/mocks/backend/` (business rules) + `app/api/mock/` (uploads).
            A server restart resets everything. Payment is confirmed by test buttons; the QR is sample text.
Not done:   Keycloak login, real gateway calls, Mux signed playback, Knock feed, admin Overview (no reference yet).
            Tickets stay open until each `features/*/api.ts` calls the gateway.
Checks:     lint, typecheck, 30 unit tests, `next build`. Demo flow steps 1-9 and the reject/resubmit paths clicked
            through with throwaway Playwright scripts in Chromium at 1440x900. No tests added to `tests/e2e/`.
            Not tested on Windows, in other browsers, or with real Keycloak.
Run:        `cd Udemy-frontend` → `copy .env.example .env.local` → `npm install` → `npm run dev` → http://localhost:3000
Decide:     1. May an instructor edit a course while it is IN_REVIEW, or a PUBLISHED one without a new review?
               The mock allows both.
            2. Removing a lecture can change an enrolled learner's progress. A certificate already earned is kept.
Open:       Root `AGENTS.md` and `README.md` were not editable; the brand row in `AGENTS.md` still names Udemy.
            `docs/progress.md` not updated.
