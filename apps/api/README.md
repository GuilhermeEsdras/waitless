# apps/api

One Spring Boot 4 application on Java 25 and Kotlin 2.5: a **modular monolith**. Module
boundaries are verified by Spring Modulith and ArchUnit, and each module is hexagonal inside
(domain and use cases import no Spring, JDBC or Kafka classes).

```text
apps/api
├── Dockerfile                         Multi-stage build, layered jar on a JRE 25 image, non-root user
├── build.gradle.kts                   Applies the waitless.spring-app and waitless.avro conventions
└── src
    ├── main
    │   ├── java/tech/esdras/waitless
    │   │   ├── WaitlessApplication.java     Entry point
    │   │   ├── WaitlessProperties.java      Typed config: CORS origins, web URL, mail, Google, demo bot
    │   │   ├── WebConfiguration.java        Strict CORS allow-list, credentials for the session cookie
    │   │   ├── KafkaConfiguration.java      SASL_SSL, PEM trust store, Avro serializers
│   │   ├── OpenApiConfiguration.java    OpenAPI 3.1 document served at /v3/api-docs
│   │   ├── RecordSchemas.java           Record components required; JSpecify @Nullable ones nullable
    │   │   ├── contracts/                   Classes generated from contracts/events (open module)
    │   │   ├── errors/                      Error codes and RFC 9457 problem responses (open module)
    │   │   ├── identity/                    Module: accounts, sign-in by email link and Google
    │   │   │   ├── domain/                  Pure Java: Email, Account
    │   │   │   ├── application/             SignIn use case: single-use, hashed, 15-minute links
    │   │   │   ├── adapter/web/             Auth endpoints, Spring Security, server-side sessions, CSRF
    │   │   │   ├── adapter/jdbc/            Account and sign-in token stores
    │   │   │   └── adapter/mail/            Resend over HTTP, or SMTP to Mailpit locally
    │   │   ├── organizations/               Module: who owns a queue
    │   │   │   └── internal/                JDBC adapter, hidden from other modules
    │   │   └── queueing/                    Module: queues and tickets (the core)
    │   │       ├── domain/                  Pure Java: Queue, Ticket state machine, value objects
    │   │       ├── application/             Use cases (QueueCommands, QueueReads) and ports
    │   │       ├── adapter/web/             REST controller
    │   │       ├── adapter/jdbc/            JdbcClient stores, atomic numbering, SKIP LOCKED
    │   │       ├── adapter/events/          Transaction boundary and outbox publisher
    │   │       ├── adapter/kafka/           Relays outbox events to Kafka as Avro
    │   │       └── demo/                    Bot that serves the public DEMO42 line
    │   ├── kotlin/tech/esdras/waitless
    │   │   └── realtime/                    Module: Kafka consumer, per-queue SSE fan-out
    │   └── resources
    │       ├── application.yaml             Virtual threads, local defaults, prod profile for the cloud
    │       └── db/migration/                Flyway: V1 core schema, V2 outbox table, V3 accounts and sessions
    └── test/java/tech/esdras/waitless
        ├── ArchitectureTest.java            ArchUnit: the domain stays framework-free
        ├── IntegrationTest.java             One shared context, so the containers start once
        ├── ModularityTest.java              Spring Modulith: no forbidden module access
        ├── OpenApiContractIT.java           contracts/openapi matches the served document
        ├── TestcontainersConfiguration.java Real PostgreSQL and Kafka for tests
        ├── identity/SignInIT.java           Links work once, CSRF, session cookie, links per email
        └── queueing/
            ├── QueueConcurrencyIT.java      200 tickets at once, 12 desks calling at once
            └── domain/                      Unit tests for the state machine and value objects
```

## How a command flows

```mermaid
sequenceDiagram
  participant Staff as Staff console
  participant API as QueueController
  participant UC as QueueCommands
  participant DB as PostgreSQL
  participant K as Kafka
  participant RT as realtime (Kotlin)
  participant Phone as Phone / TV
  Staff->>API: POST /api/queues/{code}/call-next (Idempotency-Key)
  API->>UC: callNext
  UC->>DB: SELECT ... FOR UPDATE SKIP LOCKED, update ticket, write outbox row (one transaction)
  DB-->>K: outbox relay publishes QueueEvent (Avro)
  K->>RT: consume, skip if sequence already applied
  RT->>Phone: SSE "TicketCalled"
```

## HTTP API

| Method | Path | What it does |
|---|---|---|
| `POST` | `/api/queues` | Create a queue; returns the join code and the staff key (once) |
| `GET` | `/api/queues/{code}/board` | Public board: now serving, next up |
| `POST` | `/api/queues/{code}/tickets` | Take a ticket (idempotent) |
| `GET` / `DELETE` | `/api/tickets/{token}` | Read or leave your own ticket |
| `GET` | `/api/queues/{code}/console` | Staff view (needs the staff key) |
| `POST` | `/api/queues/{code}/call-next` | Call the next ticket |
| `POST` | `/api/queues/{code}/walk-ins` | Add someone without a phone |
| `POST` | `/api/queues/{code}/tickets/{number}/{action}` | Recall, served, missed, remove |
| `POST` | `/api/queues/{code}/{open\|pause\|close}` | Change the queue status |
| `GET` | `/api/streams/queues/{queueId}` | Server-Sent Events for one queue |
| `GET` | `/api/auth/session` | Who is signed in, the CSRF token, whether Google is on |
| `POST` | `/api/auth/magic-link` | Email a sign-in link (always 202) |
| `POST` | `/api/auth/magic-link/verify` | Trade the link's token for a session |
| `POST` | `/api/auth/sign-out` | End the session |
| `GET` | `/oauth2/authorization/google` | Sign in with Google, back to `/account` |
| `GET` | `/v3/api-docs` | OpenAPI 3.1 document, also in [contracts/openapi](../../contracts/openapi/waitless-api.yaml) |
| `GET` | `/actuator/health` | Liveness and readiness |

## Run and test

```bash
./gradlew :apps:api:bootRun     # needs scripts/up.sh first (PostgreSQL, Kafka, Schema Registry, Mailpit)
./gradlew :apps:api:test        # unit, architecture and Testcontainers integration tests
```

More in [Architecture](../../docs/en/ARCHITECTURE.md) and [Decisions](../../docs/en/DECISIONS.md).
