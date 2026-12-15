---
name: finish-ticket
description: Use at the end of a ticket to run the checks, update docs, and write a short report before committing.
---
# Finish a ticket

1. Checks for what you touched:
   - backend: `./gradlew :services:<module>:build --console=plain -q`
   - frontend: `npm run lint && npm run typecheck && npm test`
2. Walk through every acceptance criterion of the ticket and confirm it.
3. Update if affected: `docs/api/<service>.md`, `Udemy-frontend/api-status/`, `.env.example`, `docs/decisions.md` (new decisions or proposals only).
4. `git status` + `git diff --stat`: no secrets, no files outside the ticket's scope.
5. Commit message: `T<id>: <short summary>`.
6. Write the handoff note `docs/handoff/T<id>.md` (about 15 lines) for the agents that depend on this ticket:
```
# T<id> — <title>
Done:       <what exists now, 2–4 lines>
Endpoints:  <METHOD path — one line each, or none>
Events:     <published / consumed, or none>
Decisions:  <anything a later ticket must know>
Open:       <problems, or contract changes needed from the coordinator>
```
7. Report (short):
```
Ticket:   T<id> — <title>
Changed:  <files or folders>
Checks:   <commands> → <pass/fail>
Open:     <anything left or needing a decision>
```
