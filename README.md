# E-learning Marketplace (Udemy-style)

University e-commerce project: a Udemy-style course marketplace.

| Folder | What it is |
| --- | --- |
| `Udemy-backend/` | Spring Boot microservices (Gradle multi-module) and the local Docker Compose services (Postgres, RabbitMQ, Keycloak) |
| `Udemy-frontend/` | Next.js web app |
| `docs/` | Scope, tickets, UI spec, API contracts, decisions |
| `.claude/` | Agent settings, hooks, rules and skills |

Status: project structure only — implementation starts with ticket T0.1 (`docs/tickets.md`).
How to run will be documented here after milestone M0.

## Local services

With Docker Desktop running:

```
cd Udemy-backend
copy .env.example .env    # first time only
docker compose up -d
```
