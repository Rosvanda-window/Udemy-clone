# Frontend rules (Next.js, WebBlock web UI structure)

Read the root `AGENTS.md` first. Page layouts: `docs/ui-spec.md`.

## Structure

```
Udemy-frontend/
├── api-status/            # each API: mocked | live
├── public/brand/          # logo files (brand only here + config/brand.ts + theme vars)
├── scripts/  tests/e2e/
└── src/
    ├── app/
    │   ├── (auth)/        # signed-out page, auth callback (login is Keycloak's page)
    │   ├── (store)/       # home, search, category/[slug], course/[slug]
    │   ├── (learner)/     # my-learning (tabs: all courses, wishlist), cart, checkout, payment/[paymentId], orders, account
    │   ├── (learn)/       # player: learn/[courseId]/lecture/[lectureId]
    │   ├── instructor/  admin/  api/
    ├── components/common/ (incl. motion/ helpers)  components/layout/  components/ui/ (shadcn)
    ├── config/            # brand.ts, site settings, env access
    ├── features/<name>/   # see below
    ├── hooks/             # shared client hooks (usePolling)
    ├── lib/               # api client + ApiError, actions/result, validation, format, table-query, files, motion (presets)
    ├── mocks/
    └── proxy.ts           # route protection by role
```

**Scaffolding note (T0.4):** this folder already contains the skeleton, so `create-next-app` cannot run in it directly. Scaffold into a temporary folder, then move the generated files in, keeping the existing folders.

## Inside `features/<name>/`

| File | Job | MVVM |
| --- | --- | --- |
| `types.ts` | Feature types | Model |
| `api.ts` | Server-side calls to the gateway; `ProblemDetail` → `ApiError` (`code`, `message`, `fieldErrors`) | Model |
| `service.ts` | Reads: `get<Page>View(userId, searchParams)` builds all data one page needs (`Promise.all`, derived values). Writes: validate `FormData`, call `api.ts`, return `ActionResult` (`ok`, `data`, `message`, `fieldErrors`, `values`), mapping backend error codes to fields | ViewModel |
| `actions.ts` | `"use server"`: get session user → call service write → revalidate path | ViewModel |
| `components/` | UI only | View |
| `index.ts` | Public exports of the feature | — |

## Rules

- Pages are Server Components: session user → `get…View` → components.
- Forms post to server actions; show `fieldErrors` by fields, `message` as a toast, keep `values` on error.
- List/table state (page, size, sort, filters, keyword) lives in the URL via `lib/table-query`.
- Client Components only for interaction: player, uploads, drag-to-reorder, KHQR countdown, filter UI. Live status uses `usePolling`. No TanStack Query, no React Hook Form.
- A feature may use another feature's `api.ts`/`service.ts`, never its components.
- `USE_MOCKS=true` → `api.ts` returns data from `mocks/`; keep `api-status/` current.
- Mock backend: data in `mocks/db.ts` (memory only; a restart resets it), business rules in `mocks/backend/`, upload and file routes in `app/api/mock/`. Only `api.ts` files call it.
- Every route has `loading.tsx` and `error.tsx`; every list has an empty state. Desktop only (min width 1280px, no mobile breakpoints).
- Motion: use the helpers in `components/common/motion/` and the presets in `lib/motion.ts` (rules: `docs/ui-spec.md` → Motion). Server Components never import `motion` directly. Respect reduced motion (`MotionConfig reducedMotion="user"`).
- `AUTH_MODE=mock` → local test accounts (`src/mocks/users.ts`); anything else → Keycloak. Always link to `/sign-in`, never to `/login`. Never deploy with `mock`.
- UI is Rean's own design (red theme, `components/common/course-cover.tsx`). Don't copy another product's look or assets.
- Env vars for all URLs/keys; `NEXT_PUBLIC_*` only for values safe in the browser.
- Libraries: shadcn/ui, Tailwind, Embla (course rows), Faker (mock data only), Fontsource (Figtree, Bricolage Grotesque), Auth.js (Keycloak), `@mux/mux-player-react`, `@mux/upchunk`, `qrcode.react`, Knock React feed (not added yet), Recharts, `motion`, `@dnd-kit` (curriculum reordering; not Motion's `Reorder`, which has reported problems with Next.js page scrolling), `pdf-lib` (certificate PDF in mock mode). Ask before adding others.

## Checks

`npm run lint && npm run typecheck && npm test` · E2E: Playwright in `tests/e2e/` (demo flow, viewport 1440×900).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
