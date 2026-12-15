---
paths: Udemy-backend/**/{client,media}/**
---
# External and cross-service clients (Bakong, Mux, Knock, S3, Feign)
- Each integration sits behind an interface + one implementation class, so tests can swap it.
- Timeout (≤5s external, ≤10s internal) + Resilience4j circuit breaker on every call; map failures to a `ProblemDetail` code, never leak raw errors.
- All base URLs, tokens and keys from environment variables; add new ones to `.env.example`.
- Verify webhook signatures (Mux) before trusting the payload.
- Bakong: payment success is decided only by payment-service after checking the amount; processing is idempotent by MD5.
- Tests use WireMock stubs only; never hit real APIs.
