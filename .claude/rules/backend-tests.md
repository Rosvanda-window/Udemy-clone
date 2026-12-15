---
paths: Udemy-backend/**/src/test/**
---
# Backend tests
- Name tests after behaviour: `shouldRejectOwnCourse`, not `test1`.
- Unit tests (JUnit 5 + Mockito) for business rules; integration tests (`@SpringBootTest` + Testcontainers Postgres/RabbitMQ) for repositories, controllers and consumers.
- Reuse one Testcontainers setup per module (shared base class or `@ServiceConnection`) to keep runs fast.
- Test security on every protected endpoint: no token → 401, wrong role → 403.
- Run only what you changed: `./gradlew :services:<module>:test --tests "*ClassName" --console=plain`.
