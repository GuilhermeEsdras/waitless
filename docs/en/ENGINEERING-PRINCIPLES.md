# Waitless: engineering principles

Principles only count when you can point at the file where they apply. Each one below says what
it means **in this repository**.

## SSOT: single source of truth

Every fact is written once. Everything else is generated from it, and CI fails if a generated
file drifts.

| Fact | Source of truth | Generated from it |
|---|---|---|
| Event shapes | `contracts/events/*.avsc` | Java and Kotlin classes, Schema Registry subjects |
| REST API | `core` controllers + DTOs | `contracts/openapi/waitless-api.yaml` → TypeScript types and error codes for `web` and `mobile` |
| Error codes | `ErrorCode` enum in `core` | OpenAPI enum → typed error messages in `web` |
| Dependency versions | `gradle/libs.versions.toml`, `package.json` (exact versions) | Every Gradle module, the lockfile |
| Design tokens | `design/tokens.json` | CSS variables, Tailwind `@theme`, PWA manifest colors, native themes |
| User-facing text | `apps/web/messages/en.json` (source) + `pt-BR.json` | Every screen. No text is hardcoded in components. |
| Queue rules (limits, defaults) | `QueuePolicy` in the domain | API validation, OpenAPI limits, form limits in `web` |

## DRY: don't repeat yourself

DRY is about knowledge, not about lines that look alike.

- **Build config** is written once in `build-logic/` convention plugins (`waitless.java-service`,
  `waitless.kotlin-service`), so every service gets the same compiler flags, test setup and
  OpenTelemetry agent.
- **The ticket component** is one React component with a `state` prop, used on the phone, the
  board and the landing page.
- **Not DRY on purpose:** each service keeps its own small copy of "queue state" (a read model).
  Sharing a database or a library of entities between services would couple their deploys.
  Two similar classes in two services are cheaper than that coupling.

## SOLID

- **Single responsibility:** a use case does one thing (`TakeTicket`, `CallNextTicket`,
  `MarkNoShow`). Controllers only translate HTTP into a use case call.
- **Open/closed:** notification channels implement `NotificationChannel`. Adding SMS later means
  a new class, not editing Web Push code.
- **Liskov:** in-memory fakes of every port (`InMemoryTickets`) pass the same contract test suite
  as the PostgreSQL adapters, so unit tests can trust them.
- **Interface segregation:** ports are small and named for what the use case needs
  (`NextWaitingTicket`, `TicketNumberIssuer`), not one giant `TicketRepository`.
- **Dependency inversion:** the domain and use cases depend on ports. Spring, JPA/JDBC and Kafka
  only appear in adapters. The domain compiles and tests without a framework.

## KISS: keep it simple

- Ticket numbers come from one SQL statement, not a distributed counter.
- SSE instead of WebSockets, because updates flow one way.
- One modular monolith for the write side, instead of five tiny services.
- Spring Modulith's event publication registry instead of a hand-written outbox relay.
- One `compose.yaml` runs everything locally.

## YAGNI: you aren't gonna need it

Not built until a real need shows up: billing, SMS/WhatsApp, Kubernetes, multi-region,
Debezium CDC, a Redis cache, GraphQL. The design leaves room for each one (see
[Product](PRODUCT.md)), and none of them is half-built "just in case".

## Patterns used, and where

| Pattern | Where | Why |
|---|---|---|
| Hexagonal architecture (ports and adapters) | Every service | Business rules testable without infrastructure |
| Aggregate | `Queue` and its `Ticket`s | One consistency boundary, one partition key |
| State machine | `Ticket` | Illegal transitions are impossible by construction |
| Value objects | `TicketNumber`, `QueueCode`, `DisplayCode` | Validation in one place, no primitive obsession |
| Transactional outbox | `core` (Spring Modulith registry) | Events are never lost and never published for rolled-back changes |
| Idempotent consumer | `realtime`, `notifications`, `insights` | At-least-once delivery without double effects |
| Idempotency key | `POST` commands in `core` | Safe retries from flaky phones |
| CQRS (light) | `core` writes, others read | Each read model shaped for its screen |
| Retry topics + dead-letter topic | `notifications` | A failing push service never blocks the queue |
| Strategy | `NotificationChannel` | New channels without touching old ones |
| Snapshot + event stream with sequence | `web` ↔ `realtime` | Correct after reconnects, sleeps and deploys |

## Tests

- **Domain and use cases:** plain unit tests with in-memory fakes. Fast, no Spring.
- **Adapters:** Testcontainers with real PostgreSQL and Kafka. No H2, no mocked SQL.
- **Concurrency:** hundreds of parallel "take ticket" and "call next" requests, then assert no
  duplicate numbers, no gaps, no ticket called twice.
- **Architecture:** Spring Modulith's `ApplicationModules.verify()` and ArchUnit rules (the domain
  imports no Spring, no adapter imports another adapter).
- **Contracts:** Schema Registry compatibility check, OpenAPI drift check.
- **Components:** every design system story renders in a real browser, in two themes and two languages;
  its interactions run and an accessibility problem fails the build. Full screens run on an example queue in
  memory, so they are stories too.
- **End to end:** Playwright with **four browser contexts at once** (staff laptop, TV, two
  phones) against the real stack, which is the multi-device demo as an automated test.
- **Load:** k6 scenarios in `load/`, run by hand, results written down with the date and machine.

## Conventions

- **English everywhere** in the repository: code, comments, commit messages, branch names, PRs,
  docs. The product itself speaks English and Brazilian Portuguese.
- **Comments explain why**, never what the next line does.
- **Branches:** `feat/…`, `fix/…`, `refactor/…`, `test/…`, `docs/…`, `chore/…`, short and
  kebab-case, for example `feat/call-next-skip-locked`.
- **Commits:** Conventional Commits, imperative, short, one change each
  (`feat(core): call next ticket with skip locked`). No AI attribution trailers.
- **Pull requests:** what changed, why, how it was tested. Small enough to review in 15 minutes.
- **Formatting is not a review topic:** Prettier, Spotless and gofmt decide. Oxlint and Error Prone run with
  zero findings allowed; an exception is written next to the code with its reason.
- **Versions pinned exactly**, lockfiles committed, upgrades in their own PR.
- **No secrets in the repository.** `.env.example` lists every variable with a fake value.
