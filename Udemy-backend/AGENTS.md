# Backend rules (Spring Boot microservices)

Read the root `AGENTS.md` first. This file adds backend-only rules.

## Gradle multi-module (Groovy DSL)

```
Udemy-backend/
├── settings.gradle               # includes every module
├── build.gradle                  # root settings
├── gradle/libs.versions.toml     # ALL library versions live here
├── buildSrc/src/main/groovy/     # convention plugins
│   ├── elearning.java-conventions.gradle
│   ├── elearning.library-conventions.gradle
│   └── elearning.spring-service-conventions.gradle
├── libs/common-lib/              # events, error handler, pagination, security config
├── platform/api-gateway/  platform/discovery-server/
└── services/user-service/ course-service/ order-service/ payment-service/ learning-service/ notification-service/
```

- A module's `build.gradle` applies one convention plugin and lists only its own dependencies. Never put a version number in a module file.
- `services/*` and `platform/*` depend only on `libs/*`, never on each other.
- Use the newest Spring Boot version supported by the current Spring Cloud release train.
- Commands (Windows: `gradlew.bat`):
  - one module: `./gradlew :services:course-service:build --console=plain -q`
  - one test class: `./gradlew :services:course-service:test --tests "*CourseServiceTest" --console=plain`
  - run: `./gradlew :services:course-service:bootRun`

## Packages: `com.elearning.<service>`, feature-first

```
com.elearning.course
├── category/   CategoryController, CategoryService, CategoryRepository, Category, CategoryMapper, dto/
├── course/     …
├── lecture/    …
├── media/      MuxClient, MuxWebhookController, StorageClient
└── shared/     config/, exception/, event/
```

Gateway: `com.elearning.gateway` · Eureka: `com.elearning.discovery` · common-lib: `com.elearning.common`.

## Conventions

- Implementation order: Flyway migration → entity → repository → DTO + mapper → service → controller → events → tests.
- Controllers return DTOs, never entities; MapStruct mappers; `@Valid` on requests.
- API paths `/api/v1/<resource>`. Lists take `page` (zero-based), `size`, `sort=field,asc|desc` and return `{ items, page, size, totalItems, totalPages }`.
- Errors: shared handler in common-lib → `ProblemDetail` with `code` (e.g. `COURSE_ALREADY_OWNED`) and `fieldErrors`. Messages are written for end users.
- IDs `UUID` · money `BigDecimal`, USD only (no currency field; round half-up to 2 decimals) · time `Instant` (UTC) · `@Version` on orders and payments.
- Current user = JWT `sub`; never trust a user ID in the body; roles via `@PreAuthorize`.
- Config: `application.yml` with `${ENV_VAR}` placeholders; profiles `local` (now) and `prod` (later).
- Every service: `/actuator/health`, springdoc at `/v3/api-docs`.
- Keep `docs/api/<service>.md` in sync with controllers.
- Events go through the outbox (`OutboxEvent` from common-lib; an `outbox_events` table in each publishing service). Never call the RabbitMQ template from business code.
- Calls between services use `/internal/**` with `X-Internal-Key` (`INTERNAL_API_KEY`). Never add `/internal/**` to the gateway routes.

## Testing

- Unit: JUnit 5 + Mockito for business rules (cart rules, 37% earnings and rounding, order/payment/course/lecture state changes).
- Integration: Spring Boot Test + Testcontainers (Postgres, RabbitMQ) for repositories, controllers, consumers.
- External clients (Bakong, Mux, Knock, S3): WireMock only.
