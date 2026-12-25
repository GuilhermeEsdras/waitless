# Waitless: architecture

## The shape in one picture

```mermaid
flowchart LR
  subgraph Devices
    M[Android pilot<br/>React Native · Expo]
    P[Customer phone<br/>PWA]
    S[Staff phone<br/>PWA]
    T[TV board<br/>browser]
  end

  W[web<br/>Next.js]
  C[core<br/>Java · Spring Boot · Spring Modulith]
  R[realtime<br/>Kotlin · SSE]
  N[notifications<br/>Kotlin · Spring Kafka · Web Push]
  I[insights<br/>Java · Kafka Streams]

  DB[(PostgreSQL)]
  K{{Kafka<br/>+ Schema Registry}}

  P & S & T -->|pages| W
  M & P & S -->|REST commands| C
  M & P & S & T -->|SSE| R
  C --> DB
  C -->|outbox: event publication registry| K
  K --> R
  K --> N
  K --> I
  I -->|queue.stats| K
  N -->|Web Push| P
```

**Commands go to `core`, events come back through Kafka.** `core` is the only module that
changes a queue. Everything else reacts to its events. This is CQRS in its simplest useful form:
one write model, several read models, and no shared database.

## Modules, one deployable

All backend modules ship as **one Spring Boot app** (`apps/api`), because one
service is simpler to run and fits in about 512 MB of RAM (decision 12). They are separated by package, checked by
Spring Modulith, and talk to each other through Kafka exactly as separate services would, so
splitting one out later changes the deployment, not the code.

| Module | Language | Owns | Why it is its own module |
|---|---|---|---|
| `core` | Java, Spring Boot, Spring Modulith | Accounts, organizations, queues, tickets, displays | The single writer. Modules (`identity`, `organizations`, `queueing`, `displays`) keep boundaries without network calls. Pre-trained with a Java 25 AOT Cache (`JEP 514`) in Docker to speed up free-tier cold starts. |
| `realtime` | Kotlin, Spring MVC on virtual threads, coroutines | Open SSE connections | Thousands of long-lived connections have a different scaling profile than CRUD. First candidate to become its own service. |
| `notifications` | Kotlin, Spring Kafka | Push subscriptions, "who to ping" state | Slow and failure-prone third parties (push services) must never slow down calling the next ticket. Retries and a dead-letter topic live here. |
| `insights` | Java, Kafka Streams | Service-time statistics | Stream processing with in-memory EWMA state stores. Produces wait-time estimates to `waitless.queue.stats.v1`. |
| `web` | TypeScript, Next.js 16.5, Go 1.26 (`route.go`) | Landing, status page, staff console, ticket page, TV board | One app, four surfaces, SSR for SEO, plus native Go Route Handlers (`/api/status`, `/api/badge/[code]`) compiled by Turbopack. |

`core` starts as a **modular monolith** on purpose. Splitting `identity` or `organizations` into
services would add network failures and no benefit at this size. Spring Modulith verifies the
module boundaries in a test, so a split stays possible later.

## The queue as an aggregate

A **queue** is the consistency boundary. Everything that must be correct together (ticket
numbers, order, who is called) lives inside one queue, and one queue is always handled by one
Kafka partition.

```mermaid
stateDiagram-v2
  [*] --> WAITING: take ticket
  WAITING --> CALLED: call next
  CALLED --> CALLED: recall
  CALLED --> SERVED: served
  CALLED --> NO_SHOW: no-show
  WAITING --> CANCELLED: leave the line / staff removes
  SERVED --> [*]
  NO_SHOW --> [*]
  CANCELLED --> [*]
```

The ticket state machine lives in the domain (`Ticket.call()`, `Ticket.serve()`...). An illegal
transition throws a domain error before any SQL runs.

## The two concurrency guarantees

These are the interesting part of the project, and each has a test that runs hundreds of
parallel requests against a real PostgreSQL.

### 1. No ticket number is issued twice, and there are no gaps

```sql
INSERT INTO service_day_counter (queue_id, service_date, last_number)
VALUES (:queueId, :today, 1)
ON CONFLICT (queue_id, service_date)
DO UPDATE SET last_number = service_day_counter.last_number + 1
RETURNING last_number;
```

One atomic statement, in the same transaction as the ticket insert. No read-then-write, no
application lock. A unique constraint on `(queue_id, service_date, number)` is the safety net.

### 2. Two desks pressing "call next" at the same moment never get the same ticket

```sql
SELECT id FROM ticket
WHERE queue_id = :queueId AND service_date = :today AND status = 'WAITING'
ORDER BY number
LIMIT 1
FOR UPDATE SKIP LOCKED;
```

`SKIP LOCKED` lets the second desk skip the row the first one is locking and take the next one,
instead of waiting or failing.

### Plus: idempotent writes

"Take a ticket" and "call next" accept an `Idempotency-Key`. A double tap or a retry on a bad
connection returns the first answer instead of creating a second ticket.

### A limit that fits a full room

Taking a ticket needs no account, so it is limited per address: 120 a minute. Everyone on a venue's
Wi-Fi shares one address, so a page that reaches the limit says the room is crowded and tries again
by itself with the same idempotency key. The address comes from the header the edge proxy overwrites,
never from `X-Forwarded-For`, which any client can make up.

## Events

### Contract

Avro schemas in `contracts/events` are the **single source of truth**. The build generates Java
and Kotlin classes from them, and the Schema Registry rejects incompatible changes
(`BACKWARD` compatibility).

Every event carries an envelope:

| Field | Meaning |
|---|---|
| `eventId` | UUID, used by consumers for deduplication |
| `queueId`, `organizationId` | Routing and tenancy |
| `sequence` | Per-queue version, strictly increasing. Clients use it to detect a gap and refetch a snapshot. |
| `occurredAt` | When it happened in the domain |
| `payload` | One of the event types below |

Event types: `QueueOpened`, `QueuePaused`, `QueueClosed`, `TicketIssued`, `TicketCalled`,
`TicketRecalled`, `TicketServed`, `TicketMarkedNoShow`, `TicketCancelled`.

No personal data goes into events: tickets travel as numbers (`A042`), never with names.

### Topics

| Topic | Key | Producer | Consumers |
|---|---|---|---|
| `waitless.queue.events.v1` | `queueId` | core | realtime, notifications, insights |
| `waitless.queue.stats.v1` | `queueId` | insights | realtime |
| `waitless.notifications.retry` / `.dlt` | `ticketId` | notifications (Spring `@RetryableTopic`, single retry topic) | notifications |

**Topic budget: 5 at most** (the three above plus the `insights` changelog topic). Every topic
has to earn its place, which keeps the broker small and the event flow easy to follow.

**One topic per aggregate, keyed by `queueId`.** All events of a queue land on the same partition,
whatever their type, and `sequence` gives their exact order. Splitting `TicketCalled` and `TicketServed` into separate topics
would lose that order.

### Getting events out safely: the outbox

`core` never calls Kafka inside a business transaction. Spring Modulith's **event publication
registry** stores each event in the same database transaction as the change (the transactional
outbox pattern), then publishes it to Kafka after commit, and retries unpublished events at
startup, then removes it. Delivery is **at least once**, so every consumer is **idempotent**.

Events are committed in order but sent in parallel, so two changes made milliseconds apart can reach
Kafka swapped. Each consumer handles that in the way its job needs:

- `realtime` and `insights` remember the last `sequence` per queue and skip anything older. Screens
  refetch the board on every event, so the newer one already shows the older one's result.
- `notifications` remembers **each applied event** for 24 hours, because a late "you're up" still has
  to reach its phone.

## Real-time delivery

- A device first loads a **snapshot** over REST (`GET /api/queues/{code}/board`), then opens an
  **SSE** stream from `realtime` (`GET /api/streams/queues/{queueId}`); each event carries the queue's `sequence` as its id.
- **SSE, not WebSockets**: updates only flow one way (commands go over REST), SSE reconnects by
  itself with `Last-Event-ID`, and it passes through proxies and HTTP/2 without special setup.
- Ticket clients read `ahead` from `GET /api/tickets/{token}`. Queue events trigger a fresh snapshot.
- If a client sees a `sequence` gap, it refetches the snapshot. This makes it correct after
  phone sleep, network switches and deploys.

### Scaling `realtime`

Step one: each instance consumes `queue.events` with its own consumer group (a broadcast) and
forwards only the queues it has viewers for. That's simple and enough for thousands of
connections per instance. Step two, only if measurements ask for it: route each queue to one
instance (consistent hashing at the load balancer) so instances don't all read everything.

## Data

PostgreSQL, one schema per module that owns data (`core`, `notifications`); no module reads
another module's tables.

`core` tables (simplified): `account`, `organization`, `membership(role)`, `invite(token_hash)`, `display(token_hash, pairing_code)`,
`location(time_zone, language)`, `queue(location_id, status, prefix, public_code, staff_key_hash)`,
`service_day_counter`, `ticket`, `idempotency_key`, and Spring Modulith's `event_publication`.

Modules keep to their own tables even inside one database: `queueing` asks `organizations`
through its public API (`Organizations.roleOf`, `Organizations.location`) instead of joining
`membership` or `location`, and `organizations` never reads queues. The dependency goes one way.

Every business table has `organization_id`, so the model is multi-tenant from the first
migration. Row Level Security can be switched on later without changing queries.

## Auth

- **Business users**: Spring Security with **one-time-token (magic link) login** and **Google
  OAuth2**. Server-side sessions (Spring Session JDBC) in an `HttpOnly`, `Secure`,
  `SameSite=Lax` cookie, with CSRF protection.
- **Staff**: a staff command (call next, served, walk-in, pause) passes when the caller is a
  member of the queue's organization, by session, or holds the queue's staff key. Any request
  that sends the session cookie must also carry the CSRF token, whatever its path; requests with
  a staff key or no credentials at all send no cookie and need none.
- **Roles**: `OWNER`, `MANAGER` and `STAFF` cover the whole organization. Every role runs
  queues; owners and managers also edit places and queues and invite people. A manager can only
  invite or remove staff, only an owner changes roles, and the last owner can't leave. The API
  checks the role on every command; the web only hides what the role can't do.
- **Invites**: a 256-bit secret in the link's URL fragment, only its SHA-256 hash stored, single
  use, 7 days. Accepting it creates the account if needed and signs it in, which is safe because
  only that inbox received it. Email goes through one `mail` module (Resend in production, SMTP
  to Mailpit locally) in the invitee's language.
- **Customers**: no account. The ticket link holds a 128-bit random token. Only its SHA-256 hash
  is stored.
- **TV boards**: `/display` asks for a pairing and shows a 6-character code for 10 minutes.
  Staff type it in the queue's console (with their session or staff key), which binds the TV's
  token to that queue. The token is a 128-bit secret kept in the TV's local storage and stored
  only as a SHA-256 hash; it can only read which queue to show, so the TV holds no staff power,
  and it survives reloads. Unpairing, or archiving the queue, sends the TV back to a new code.
- The web app is served from `lab.esdras.tech/waitless`; the API and streams live at
  `waitless-api.esdras.tech`. Both are on `esdras.tech`, so they are the same site: the session
  cookie (`SameSite=Lax`) works with `fetch(..., { credentials: 'include' })` and a strict CORS
  allow-list. API and SSE traffic go straight to the API, never through serverless functions,
  so long-lived streams stay open.

## Observability

A local run with `-Ptracing` attaches the OpenTelemetry Java agent, which carries the trace context
through Kafka headers. One trace shows "staff pressed call next" → SQL → outbox → Kafka →
`realtime`, `notifications` and `insights`. One `grafana/otel-lgtm` container shows traces, metrics
and logs. The agent is not in the jar, which keeps the deployed API small.

Load and live-delivery results are in [`load/`](../../load/README.md).

## Repository layout

```text
waitless/
├── apps/mobile/              Expo: optional Android customer pilot (in development)
├── apps/web/                 Next.js: landing, console, ticket, board (PWA)
├── apps/api/                 One Spring Boot app (Java + Kotlin), Spring Modulith modules:
│                             core (identity, organizations, queueing, displays), realtime,
│                             notifications, insights
├── contracts/events/         Avro schemas (single source of truth for events)
├── contracts/openapi/        OpenAPI generated from core (checked in, CI fails on drift)
├── build-logic/              Gradle convention plugins (shared build config, written once)
├── gradle/libs.versions.toml Version catalog (single source of truth for versions)
├── design/tokens.json        Design tokens (single source of truth for the UI)
├── infra/compose.yaml        Kafka (KRaft), Schema Registry, PostgreSQL, Mailpit, Grafana LGTM
├── load/                     k6 scenarios
└── docs/                     en, pt-BR, brand, screenshots
```

## Deployment

| Piece | Runs on |
|---|---|
| Web (Next.js, static and server-rendered pages) | Vercel |
| API (one Spring Boot Docker image, health check on `/actuator/health`) | Render |
| Kafka with Karapace Schema Registry (TLS, SASL/SCRAM) | Aiven |
| PostgreSQL (TLS) | Aiven |

The API is a single container image, so any container host can run it. `infra/compose.yaml`
mirrors the same services for local development only.
