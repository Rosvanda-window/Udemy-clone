---
name: backend-feature
description: Step-by-step procedure for building a backend feature in a Spring Boot service (migration, entity, API, events, tests).
---
# Build a backend feature

Package: `com.elearning.<service>.<feature>/` (feature-first). Rules: `Udemy-backend/AGENTS.md`.

1. **Migration** `src/main/resources/db/migration/V<next>__<desc>.sql`.
2. **Entity** + **repository** (Spring Data JPA). `@Version` where concurrent updates happen.
3. **DTOs** (`dto/`, Java records) + **MapStruct mapper**.
4. **Service**: business rules; throw domain exceptions that the shared handler maps to `ProblemDetail` + `code`.
5. **Controller**: `/api/v1/...`, `@Valid`, `@PreAuthorize`, user from JWT `sub`, paginated lists.
6. **Events** (if the ticket has them): publish after commit; idempotent consumers with DLQ.
7. **Tests**: unit tests for each business rule; one integration test per endpoint/consumer (Testcontainers); WireMock for external APIs; 401/403 checks.
8. **Docs**: update `docs/api/<service>.md` and `.env.example`.
9. Verify: `./gradlew :services:<module>:build --console=plain -q`.
