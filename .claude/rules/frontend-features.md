---
paths: Udemy-frontend/src/features/**
---
# Feature folders
- Files: `types.ts` · `api.ts` (server-side gateway calls, `ApiError`) · `service.ts` (`get<Page>View` reads, validated writes returning `ActionResult`) · `actions.ts` ("use server" wrappers) · `components/` (UI only) · `index.ts`.
- `api.ts` uses the shared client in `lib/`; with `USE_MOCKS=true` it returns `mocks/` data. Update `api-status/` when an API goes from mocked to live.
- Map backend `code` values to form fields in `service.ts`, as WebBlock does.
- Never import another feature's components; its `api.ts`/`service.ts` are fine.
