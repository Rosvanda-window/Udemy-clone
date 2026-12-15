---
name: start-ticket
description: Use at the start of any ticket (T0.1–T7.2) to load only the context that ticket needs and plan the work.
---
# Start a ticket

1. Find the ticket: `grep -n "^\*\*T<id>" docs/tickets.md`, then read only that ticket's lines.
2. Read only the parts of `docs/phase1-scope.md` it refers to (grep the business rule, event, or flow name).
3. Read the contract in `docs/api/<service>.md` if it exists. If the ticket adds endpoints and none exists, write it first (`api-contract` skill).
4. List the files you expect to create or change, and anything unclear. Ask the user only if a decision is needed.
5. Read `docs/handoff/T<id>.md` for each ticket yours depends on (`docs/progress.md` lists them) — only those.
6. Then follow `backend-feature` or `frontend-feature`.
