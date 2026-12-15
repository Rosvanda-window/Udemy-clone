# UI-store — Rean brand, store pages and mock login (2026-12-14)
Done:       Rean brand (red theme, logo, fonts, cover art); home, `/search`, `/category/[slug]`, `/course/[slug]`; `features/catalog` (types, api, service, filters, components) with 42 mock courses; mock `/login` + `/register`; not-found pages.
Partly:     Ticket T3.4. Still open: My Learning + Wishlist tab, Mux Player preview, real gateway calls in `features/catalog/api.ts`.
Not saved:  Add to cart, Enroll now and wishlist only show a message. Sign-up accounts are lost when the server restarts.
Checks:     lint, typecheck, 30 tests, `next build`; clicked through in Chromium at 1440x900.
Run:        `cd Udemy-frontend` → `copy .env.example .env.local` → `npm install` → `npm run dev` → http://localhost:3000
Expected:   404 on links to pages not built yet (cart, my learning, orders, account, instructor, admin).
Open:       Root `AGENTS.md` and `README.md` were not editable; the brand row in `AGENTS.md` still names Udemy. `docs/progress.md` not updated.
