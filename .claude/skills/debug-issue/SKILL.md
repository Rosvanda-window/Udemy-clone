---
name: debug-issue
description: Use whenever something fails (test, build, runtime error, wrong behaviour) — evidence-first debugging protocol and report format.
---
# Debug an issue (evidence first)

1. **Reproduce**: run the exact failing command or steps; record the command.
2. **Collect evidence**: the relevant lines only — stack trace top frames, error message, HTTP request/response, `docker compose logs --tail=50 <service>`.
3. **Hypothesis**: one sentence describing the suspected mechanism.
4. **Isolate**: test one suspect at a time (service, config/env var, data, dependency version) and record each result.
5. **Prove the cause** before changing code. Then make the smallest fix and re-run the reproduction.

Report:
```
Symptom:   <what failed>
Reproduce: <command/steps>
Evidence:  <key lines>
Cause:     <proven mechanism>
Fix:       <what changed> · Verified by: <command + result>
```
