---
name: frontend-feature
description: Step-by-step procedure for building a frontend feature or page in the Next.js app (WebBlock structure, server-first).
---
# Build a frontend feature

Rules: `Udemy-frontend/AGENTS.md` · Layout: the page's section in `docs/ui-spec.md`.

1. **types.ts** from the contract in `docs/api/<service>.md`.
2. **api.ts**: one function per endpoint via the shared client; mock branch reading `mocks/<feature>.ts`. Set the API in `api-status/` to `mocked` or `live`.
3. **service.ts**: `get<Page>View(userId, searchParams)` for each page; write functions that validate `FormData` and return `ActionResult`; map backend error `code`s to fields.
4. **actions.ts**: "use server" wrappers that call service writes and revalidate.
5. **components/**: UI only; reuse `components/common` and shadcn `components/ui`.
6. **Route** in `src/app/...`: Server Component page + `loading.tsx` + `error.tsx`.
7. **Motion**: use the helpers in `components/common/motion/` per `docs/ui-spec.md` → Motion; no Tailwind `transition-*` on animated elements.
8. Verify: `npm run lint && npm run typecheck && npm test`; check the page in the browser at 1440px wide (desktop only).
