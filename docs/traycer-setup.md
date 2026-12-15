# Setting up the project in Traycer

> Note (2026-12-10): Traycer is no longer the plan. Claude coordinates parallel agents (see `docs/progress.md` and `docs/handoff/`). This file is kept for reference.

## 1. Prepare the repo
1. The structure is ready in `H:\Project\Udemy-clone`. Initialise Git there (`git init`), keep the GitHub repo **private**, and make a first commit: `chore: project structure and rules`.
2. Open the **root folder** (`Udemy-clone`, not a sub-folder) in Traycer and connect your coding agent.
3. Rules load in layers: root `AGENTS.md`/`CLAUDE.md` always; `Udemy-backend/` or `Udemy-frontend/` rules when the agent works there; `.claude/rules/` only for matching files; `.claude/skills/` only when used.

## 2. Create the Epic
1. Create a Task called **E-learning Platform — Phase 1** and switch the chat to **Epic Mode**.
2. Ask Traycer to create specs from the docs, for example:
   > Read AGENTS.md, Udemy-backend/AGENTS.md, Udemy-frontend/AGENTS.md, docs/phase1-scope.md, docs/ui-spec.md and docs/tickets.md. Create one spec per area: Architecture & conventions, Auth & accounts, Course studio & Mux, Catalog, Checkout & Bakong payment, Learning & certificates, Notifications & dashboards. Keep the business rules and acceptance criteria exactly as written.
3. Ask Traycer to create tickets from `docs/tickets.md` (one ticket per T-number, linked to its spec).
4. Review the specs and tickets and fix anything that changed meaning.

## 3. Work through the tickets
- Hand off **one ticket at a time**, in order (T0.1 → T0.2 → …). Avoid executing the whole Epic automatically while you are learning the codebase.
- After each ticket: run Traycer's verification, read the diff, run the app, then commit.
- If something fails, ask the agent to use the `debug-issue` skill (debugging protocol in the root `AGENTS.md`) before fixing.

## 4. Accounts you need (create them before the milestone that needs them)

| When | Account | Notes |
| --- | --- | --- |
| M2 | Mux | Use the development environment; create a signing key and a webhook secret |
| M2 | cloudflared (or ngrok) | Free tunnel so Mux can reach your local gateway |
| M4 | Bakong developer access | Register at api-bakong.nbc.gov.kh; you also need a Bakong account ID to receive payments. Registration can take time — start early. |
| M6 | Knock | Use the development environment; connect an email provider (e.g. Resend) |
