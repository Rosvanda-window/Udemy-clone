---
paths: docs/api/**
---
# API contract files
- One file per service; write or update it before the endpoint is built. Format: see the `api-contract` skill.
- Every endpoint lists: method + path, auth/role, request, response, error `code`s.
- The frontend builds only against what is written here.
