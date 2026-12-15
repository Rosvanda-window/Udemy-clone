---
name: api-contract
description: Template and rules for writing or updating an API contract in docs/api/<service>.md before building endpoints.
---
# Write an API contract

File: `docs/api/<service>.md`. One section per endpoint:

```
### POST /api/v1/courses
Auth: INSTRUCTOR
Request:  { "title": string (1–120), "categoryId": uuid, "price": number ≥ 0 (0 = free), "learningPoints": string[], "requirements": string[] }
Response: 201 CourseDto { id, title, status: "DRAFT", … }
Errors:   400 VALIDATION_FAILED (fieldErrors) · 404 CATEGORY_NOT_FOUND
```

- Lists: query `page`, `size`, `sort`; response `{ items, page, size, totalItems, totalPages }`.
- Errors: `ProblemDetail` with `code` and `fieldErrors`. List every `code` the endpoint can return.
- Keep DTO shapes in one "Models" section at the top of the file and refer to them by name.
- Webhooks and events are documented in `docs/phase1-scope.md`, not here.
