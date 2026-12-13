<a id="top"></a>

<p align="center">
  <a href="../../README.md">
    <img src="../../docs/brand/assets/icon.svg" alt="Waitless" width="38">
  </a>
</p>

<h1 align="center">apps/api</h1>

<p align="center">
  <strong>The transactional core, real-time SSE fan-out, and Web Push engine in one 512 MB Spring Boot deployable.</strong>
</p>

<p align="center">
  <img alt="Java 25" src="https://img.shields.io/badge/Java_25-E76F00?style=flat-square&logo=openjdk&logoColor=white">
  <img alt="Spring Boot 4.2" src="https://img.shields.io/badge/Spring_Boot_4.2-6DB33F?style=flat-square&logo=springboot&logoColor=white">
  <img alt="Spring Modulith 2.2" src="https://img.shields.io/badge/Spring_Modulith-2.2-6DB33F?style=flat-square&logo=spring&logoColor=white">
  <img alt="Kotlin 2.5" src="https://img.shields.io/badge/Kotlin_2.5-7F52FF?style=flat-square&logo=kotlin&logoColor=white">
  <img alt="Apache Kafka 4" src="https://img.shields.io/badge/Apache_Kafka_4-231F20?style=flat-square&logo=apachekafka&logoColor=white">
  <img alt="PostgreSQL 18" src="https://img.shields.io/badge/PostgreSQL_18-4169E1?style=flat-square&logo=postgresql&logoColor=white">
  <img alt="Flyway" src="https://img.shields.io/badge/Flyway-CC0200?style=flat-square&logo=flyway&logoColor=white">
  <img alt="JUnit 5" src="https://img.shields.io/badge/JUnit_5-25A162?style=flat-square&logo=junit5&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white">
</p>

<p align="center">
  📍 <a href="../../README.md">Waitless</a> / <strong>apps/api</strong> · Step 1 of 8<br>
  <strong>api</strong> · <a href="../web/README.md">web</a> · <a href="../../contracts/README.md">contracts</a> · <a href="../../design/README.md">design</a> · <a href="../../build-logic/README.md">build-logic</a> · <a href="../../infra/README.md">infra</a> · <a href="../../scripts/README.md">scripts</a> · <a href="../../docs/README.md">docs</a>
</p>

---

## Table of Contents

- [Why this folder exists](#why-this-folder-exists)
- [Module architecture](#module-architecture)
- [How a command travels end to end](#how-a-command-travels-end-to-end)
- [Code highlights from the real codebase](#code-highlights-from-the-real-codebase)
- [Modules at a glance](#modules-at-a-glance)
- [Kafka topics and consumer groups](#kafka-topics-and-consumer-groups)
- [Deep-dive references](#deep-dive-references)
- [Run and test](#run-and-test)

## Why this folder exists

Running a small barbershop or clinic queue does not justify paying for four separate microservices,
service meshes, and distributed transactions. At the same time, jamming auth, ticket issuance, SSE
streaming, and third-party push retries into one tangled ball of mud is how small backends break under
load.

`apps/api` solves both at once: it ships as **one layered Docker container** tuned for ~512 MB of RAM with a pre-trained **Java 25 AOT Cache (JEP 514)**
([`Dockerfile`](Dockerfile)), while acting like cleanly separated services inside. Java 25 owns the
hexagonal write modules (`identity`, `organizations`, `queueing`), Kotlin 2.5 owns the async/reactive
consumers (`realtime`, `notifications`), and **Spring Modulith + ArchUnit** fail the build if any
module reaches across a boundary or imports Spring into pure domain logic.

> [!IMPORTANT]
> Commands (`core`) write state and an outbox row in the exact same PostgreSQL transaction. Side
> effects (live TV updates and mobile push alerts) happen asynchronously over Kafka, so a slow push
> gateway can never stall a staff member tapping **Call next**.

## Module architecture

```mermaid
flowchart TB
  subgraph Open["Open Shared Modules"]
    Contracts["contracts<br/>Avro QueueEvent"]
    Errors["errors<br/>RFC 9457 Problems"]
    Mail["mail<br/>Resend HTTP / SMTP"]
    Audit["audit<br/>Audit trail &amp; rate limiter"]
  end

  subgraph Core["Write Side (Java 25 · Hexagonal)"]
    Identity["identity<br/>Magic link, Google OAuth2, Session"]
    Orgs["organizations<br/>Places, locations, roles, invites"]
    Queueing["queueing<br/>Queues, tickets, desks, displays, outbox"]
    Admin["admin<br/>Telemetry &amp; platform governance"]
  end

  Kafka{{"Apache Kafka<br/>+ Karapace Schema Registry"}}
  DB[("PostgreSQL 18<br/>core, notifications &amp; analytics schemas")]

  subgraph Consumers["Event Consumers & Streams (Kotlin 2.5 & Java 25)"]
    Realtime["realtime<br/>SSE fan-out, stats &amp; viewer presence"]
    Notifications["notifications<br/>Web Push (VAPID) + Retry/DLT"]
    Insights["insights<br/>Kafka Streams EWMA pace"]
  end

  Queueing -->|public API| Orgs
  Queueing -->|public API| Insights
  Identity --> Mail
  Orgs --> Mail
  Admin -->|DemoControl &amp; QueueControl| Queueing
  Admin --> Audit
  Core --> DB
  Queueing -->|outbox relay| Kafka
  Kafka --> Realtime
  Kafka --> Notifications
  Kafka --> Insights
  Insights -->|queue.stats| Kafka
  Notifications -->|Tickets SPI| Queueing
```

## How a command travels end to end

```mermaid
sequenceDiagram
  actor Staff as Staff Console
  participant Web as QueueController
  participant UC as QueueCommands
  participant DB as PostgreSQL (core)
  participant Kafka as Kafka (waitless.queue.events.v1)
  participant RT as realtime (Kotlin)
  participant Push as notifications (Kotlin)

  Staff->>Web: POST /api/queues/{code}/call-next (Idempotency-Key)
  Web->>UC: callNext(code, desk, auth)
  UC->>DB: SELECT ... FOR UPDATE SKIP LOCKED + UPDATE ticket + INSERT outbox
  DB-->>Web: 200 TicketView
  DB-->>Kafka: Outbox relay publishes Avro QueueEvent
  par Fan-out
    Kafka->>RT: QueueEventsConsumer (dedup by sequence)
    RT-->>Staff: SSE "queue" TicketCalled
  and Web Push
    Kafka->>Push: NotificationConsumer (idempotent cursor)
    Push-->>Staff: Alert "3 away" or "Your turn"
  end
```

## Code highlights from the real codebase

### 1. Zero-gap ticket numbers and lock-free desks in PostgreSQL

Waitless avoids distributed locks completely. Ticket numbering uses a single atomic PostgreSQL
upsert, and multi-desk calling uses `FOR UPDATE SKIP LOCKED` inside
[`JdbcTicketStore.java`](src/main/java/tech/esdras/waitless/queueing/adapter/jdbc/JdbcTicketStore.java):

```java
@Override
public int issueNumber(UUID queueId, LocalDate serviceDate) {
    // One atomic statement in the caller's transaction: no read-then-write, no application lock.
    return jdbc.sql("""
            insert into service_day_counter (queue_id, service_date, last_number)
            values (:queueId, :day, 1)
            on conflict (queue_id, service_date)
            do update set last_number = service_day_counter.last_number + 1
            returning last_number
            """)
            .param("queueId", queueId)
            .param("day", serviceDate)
            .query(Integer.class)
            .single();
}

@Override
public Optional<Ticket> lockNextWaiting(UUID queueId, LocalDate serviceDate) {
    // SKIP LOCKED: a second desk skips the row the first one holds and takes the next one.
    return jdbc.sql("""
            select * from ticket
            where queue_id = :q and service_date = :d and status = 'WAITING'
            order by number
            limit 1
            for update skip locked
            """)
            .param("q", queueId)
            .param("d", serviceDate)
            .query(JdbcTicketStore::map)
            .optional();
}
```

### 2. Idempotent Kafka-to-SSE broadcast in Kotlin

Every running API instance maintains its own ephemeral consumer group and filters out duplicate or
out-of-order deliveries using the per-queue `sequence` inside
[`QueueEventsConsumer.kt`](src/main/kotlin/tech/esdras/waitless/realtime/QueueEventsConsumer.kt):

```kotlin
@KafkaListener(
    topics = ["waitless.queue.events.v1"],
    groupId = "\${waitless.realtime.group-id}",
    properties = ["auto.offset.reset=latest"],
)
fun on(event: QueueEvent) {
    val queueId = event.queueId
    val seen = lastSequence[queueId]
    if (seen != null && event.sequence <= seen) return
    lastSequence[queueId] = event.sequence
    streams.broadcast(event.toUpdate())
}
```

### 3. Single-topic Web Push retries without blowing the Aiven budget

In Aiven Free, Waitless keeps total Kafka topics under 5. Using `SameIntervalTopicReuseStrategy.SINGLE_TOPIC`,
[`NotificationConsumer.kt`](src/main/kotlin/tech/esdras/waitless/notifications/NotificationConsumer.kt)
handles transient push failures across one retry topic and one dead-letter topic:

```kotlin
@RetryableTopic(
    attempts = "\${waitless.notifications.retry-attempts:3}",
    backOff = BackOff(delayString = "\${waitless.notifications.retry-delay-ms:5000}"),
    sameIntervalTopicReuseStrategy = SameIntervalTopicReuseStrategy.SINGLE_TOPIC,
    retryTopicSuffix = ".notifications.retry",
    dltTopicSuffix = ".notifications.dlt",
    numPartitions = "2",
    replicationFactor = "-1",
    include = [RetryableDeliveryException::class],
)
@KafkaListener(topics = ["waitless.queue.events.v1"], groupId = "waitless-notifications")
fun on(event: QueueEvent, @Header(KafkaHeaders.RECEIVED_TOPIC) topic: String) {
    service.handle(event, isRetry = topic != "waitless.queue.events.v1")
}
```

## Modules at a glance

| Module | Language | Responsibility | Entry point |
|---|---|---|---|
| `identity` | Java 25 | Magic-link sign-in, Google OAuth2, Spring Session JDBC, CSRF | [`AuthController.java`](src/main/java/tech/esdras/waitless/identity/adapter/web/AuthController.java) |
| `organizations` | Java 25 | Organizations, locations, memberships, roles (`OWNER`, `MANAGER`, `STAFF`), invites | [`PlacesController.java`](src/main/java/tech/esdras/waitless/organizations/adapter/web/PlacesController.java) |
| `queueing` | Java 25 | Queues, atomic tickets, desks, displays, outbox relay, `DEMO42` bot, retention job | [`QueueController.java`](src/main/java/tech/esdras/waitless/queueing/adapter/web/QueueController.java) |
| `admin` | Java 25 | Privacy-safe page analytics, superadmin platform governance, org/queue/account control | [`AdminController.java`](src/main/java/tech/esdras/waitless/admin/AdminController.java) |
| `realtime` | Kotlin 2.5 | Consumes Kafka events, tracks live viewers, pushes SSE streams | [`StreamController.kt`](src/main/kotlin/tech/esdras/waitless/realtime/StreamController.kt) |
| `notifications` | Kotlin 2.5 | Pure JDK 25 VAPID + RFC 8291 Web Push encryption, retry/DLT consumer, cleanup | [`PushController.kt`](src/main/kotlin/tech/esdras/waitless/notifications/PushController.kt) |
| `insights` | Java 25 | Kafka Streams EWMA service-time estimator (in-memory store, zero RocksDB overhead) | [`QueueInsights.java`](src/main/java/tech/esdras/waitless/insights/QueueInsights.java) |
| `audit` | Java 25 | Origin/IP/actor audit trail and production sliding-window rate limiter, keyed by the real client address | [`AuditTrail.java`](src/main/java/tech/esdras/waitless/audit/AuditTrail.java) |
| `mail` | Java 25 | Shared email templates in EN/PT-BR via Resend HTTP API or local Mailpit SMTP | [`MailSender.java`](src/main/java/tech/esdras/waitless/mail/MailSender.java) |
| `errors` | Java 25 | Semantic domain error codes mapped to RFC 9457 `application/problem+json` | [`ProblemHandler.java`](src/main/java/tech/esdras/waitless/errors/ProblemHandler.java) |
| `contracts` | Java (gen) | Avro classes generated at build time from `contracts/events/*.avsc` | [`package-info.java`](src/main/java/tech/esdras/waitless/contracts/package-info.java) |

## Kafka topics and consumer groups

| Topic | Key | Partitions | Producer | Consumers | Status |
|---|---|---|---|---|---|
| `waitless.queue.events.v1` | `queueId` | 2 | `core` outbox | `realtime-*`, `waitless-notifications`, `waitless-insights` | Live |
| `waitless.queue.events.v1.notifications.retry` | `queueId` | 2 | `notifications` | `waitless-notifications.notifications.retry` | Live |
| `waitless.queue.events.v1.notifications.dlt` | `queueId` | 2 | `notifications` | `waitless-notifications.notifications.dlt` | Live |
| `waitless.queue.stats.v1` | `queueId` | 1 | `insights` | `realtime-*-stats` | Live |

## Deep-dive references

<details>
<summary>📂 Complete source, migration, and test directory tree</summary>

```text
apps/api
├── Dockerfile                         Layered JRE 25 image tuned for 512 MB (-XX:MaxRAMPercentage=70)
├── build.gradle.kts                   Applies waitless.spring-app + waitless.avro
└── src
    ├── main
    │   ├── java/tech/esdras/waitless
    │   │   ├── WaitlessApplication.java     Entry point
    │   │   ├── WaitlessProperties.java      Typed config (CORS, webUrl, mail, Google, demo, admin, push)
    │   │   ├── KafkaConfiguration.java      SASL_SSL, PEM trust store, Avro serializers
    │   │   ├── OpenApiConfiguration.java    OpenAPI 3.1 served at /v3/api-docs
    │   │   ├── audit/                       AuditTrail and sliding-window RateLimiter (open module)
    │   │   ├── contracts/                   Generated Avro classes (open module)
    │   │   ├── errors/                      DomainException, ErrorCode, ProblemHandler
    │   │   ├── mail/                        Resend / SMTP senders + bilingual EmailCopy
    │   │   ├── identity/                    domain/, application/, adapter/{web,jdbc,mail}
    │   │   ├── organizations/               domain/, application/, adapter/{web,jdbc,mail}
    │   │   ├── queueing/                    domain/, application/, adapter/{web,jdbc,events,kafka}, demo/
    │   │   ├── insights/                    QueueInsights, ServiceTimeTracker, QueueInsightsTopology
    │   │   └── admin/                       AnalyticsController, AdminController, AdminAnalyticsStore
    │   ├── kotlin/tech/esdras/waitless
    │   │   ├── realtime/                    QueueEventsConsumer, QueueStatsConsumer, QueuePresence, QueueStreams, StreamController
    │   │   └── notifications/               WebPushCrypto, WebPushChannel, NotificationService, NotificationConsumer
    │   └── resources
    │       ├── application.yaml             Virtual threads, local defaults, prod profile
    │       └── db/migration/                Flyway V1 through V12
    └── test
        ├── java/tech/esdras/waitless
        │   ├── ArchitectureTest.java        ArchUnit: domain stays framework-free
        │   ├── ModularityTest.java          Spring Modulith boundary checks
        │   ├── OpenApiContractIT.java       Fails if /v3/api-docs drifts from contracts/openapi
        │   ├── TestcontainersConfiguration.java Shared PostgreSQL + Kafka containers
        │   ├── admin/AdminIT.java           Telemetry, demo controls, org governance, audit
        │   ├── audit/RateLimiterTest.java   Sliding-window rate-limiter unit tests
        │   ├── identity/SignInIT.java
        │   ├── insights/                    QueueInsightsTopologyTest, InsightsIT
        │   ├── organizations/               PlacesIT, TeamIT
        │   ├── notifications/               NotificationsIT
        │   └── queueing/                    QueueConcurrencyIT, QueueManagementIT, DisplayPairingIT, DataRetentionIT
        └── kotlin/tech/esdras/waitless/notifications/WebPushCryptoTest.kt
```

</details>

<details>
<summary>🌐 Complete HTTP API catalog (from contracts/openapi/waitless-api.yaml)</summary>

| Area | Method & Path | Purpose |
|---|---|---|
| **Auth** | `POST /api/auth/magic-link` | Send single-use sign-in email (always returns `202`) |
| | `POST /api/auth/magic-link/verify` | Exchange magic-link token for session cookie |
| | `GET /api/auth/session` | Current user, organizations, CSRF token, Google status |
| | `POST /api/auth/sign-out` | Invalidate server-side session |
| | `GET /oauth2/authorization/google` | Google OAuth2 sign-in redirect back to `/account` |
| **Places** | `GET / POST /api/me/organizations` | List or create organizations |
| | `GET / PATCH /api/me/organizations/{id}` | Read or rename organization |
| | `GET /api/me/organizations/{id}/queues` | List queues and locations for organization |
| | `GET /api/me/organizations/{id}/activity` | Recent closed/served tickets across queues |
| | `POST /api/me/organizations/{id}/locations` | Add a new physical location |
| | `PATCH /api/me/locations/{id}` | Rename or update location timezone/language |
| | `POST /api/me/locations/{id}/queues` | Create a queue under a location |
| **Team** | `GET /api/me/organizations/{id}/team` | List members and pending invites |
| | `POST /api/me/organizations/{id}/invites` | Send email invite (`MANAGER` or `STAFF`) |
| | `DELETE /api/me/invites/{id}` | Revoke pending invite |
| | `PATCH / DELETE /api/me/organizations/{id}/members/{accountId}` | Change member role or remove member |
| | `POST /api/invites/preview` & `/api/invites/accept` | Preview or accept invite token |
| **Queues** | `POST /api/queues` | Create anonymous quick queue (returns staff key once) |
| | `POST /api/me/queues/claimable` & `/api/me/queues/claim` | Inspect or claim anonymous queues into an org |
| | `PATCH / DELETE /api/me/queues/{code}` | Rename, configure desks, or archive a queue |
| | `GET /api/queues/{code}/board` & `/card` | Public queue board snapshot or join card summary |
| | `POST /api/queues/{code}/tickets` | Issue customer ticket (idempotent) |
| | `GET / DELETE /api/tickets/{token}` | Customer reads live ticket or leaves queue |
| | `GET /api/queues/{code}/console` | Staff console snapshot (session or `X-Staff-Key`) |
| | `POST /api/queues/{code}/call-next` | Lock and call next waiting ticket (`SKIP LOCKED`) |
| | `POST /api/queues/{code}/walk-ins` | Issue ticket for customer without phone |
| | `POST /api/queues/{code}/tickets/{number}/{action}` | `recall`, `served`, `no-show`, `cancel` |
| | `POST /api/queues/{code}/{status}` | `open`, `pause`, `close` |
| **Displays** | `POST /api/displays` & `GET /api/displays/current` | Generate TV pairing code or poll bound queue |
| | `GET / POST /api/queues/{code}/displays` & `DELETE .../{id}` | List, pair, or unpair TV displays for a queue |
| **Streams & Push** | `GET /api/streams/queues/{queueId}` | SSE stream (`queue` and `viewers` events) |
| | `GET /api/push/config` | Return whether Web Push is enabled + VAPID public key |
| | `POST / DELETE /api/tickets/{token}/push` | Subscribe or unsubscribe ticket to Web Push alerts |
| **Analytics** | `POST /api/analytics/visit` | Privacy-safe daily hashed visit beacon (token paths redacted) |
| **Superadmin** | `GET /api/admin/overview` | Platform KPIs, daily charts, top paths, demo state |
| | `POST /api/admin/demo/{pause,resume,reset}` | Control or reset the public `DEMO42` queue bot |
| | `GET / PATCH / DELETE /api/admin/queues/...` | Inspect, open/pause/close, rename, desks, archive, delete queues |
| | `GET / PATCH / DELETE /api/admin/organizations/...` | Full org detail, locations, queues, team members, invites, delete org |
| | `GET / POST /api/admin/accounts/...` | List accounts, suspend/unsuspend, revoke active sessions |
| | `GET /api/admin/audit` | Query origin-tracked security and governance audit trail |
| **Meta** | `GET /v3/api-docs` & `GET /actuator/health(/liveness)` | OpenAPI 3.1 spec, full health, and lightweight liveness probe for keep-alive monitors |

</details>

<details>
<summary>🗄️ Flyway migrations (V1 to V10) across PostgreSQL schemas</summary>

| Version | Schema | File | Tables & Changes |
|---|---|---|---|
| `V1` | `core` | [`V1__core.sql`](src/main/resources/db/migration/V1__core.sql) | `queue`, `service_day_counter`, `ticket`, `idempotency_key` |
| `V2` | `core` | [`V2__event_publication.sql`](src/main/resources/db/migration/V2__event_publication.sql) | `event_publication` (Spring Modulith transactional outbox) |
| `V3` | `core` | [`V3__identity.sql`](src/main/resources/db/migration/V3__identity.sql) | `account`, `sign_in_token`, `spring_session`, `spring_session_attributes` |
| `V4` | `core` | [`V4__places.sql`](src/main/resources/db/migration/V4__places.sql) | `organization`, `location`, `membership` |
| `V5` | `core` | [`V5__invites.sql`](src/main/resources/db/migration/V5__invites.sql) | `invite` |
| `V6` | `core` | [`V6__displays.sql`](src/main/resources/db/migration/V6__displays.sql) | `display` (short pairing code + hashed TV token) |
| `V7` | `core` | [`V7__queue_desks_and_activity.sql`](src/main/resources/db/migration/V7__queue_desks_and_activity.sql) | `queue.desks` and indexes for recent served activity |
| `V8` | `notifications` | [`V8__notifications.sql`](src/main/resources/db/migration/V8__notifications.sql) | `notifications.push_subscription`, `notifications.queue_cursor` |
| `V9` | `analytics` | [`V9__analytics.sql`](src/main/resources/db/migration/V9__analytics.sql) | `analytics.page_visit` daily salted-hash visitor beacons |
| `V10` | `core`, `analytics` | [`V10__admin_governance.sql`](src/main/resources/db/migration/V10__admin_governance.sql) | `core.account.suspended_at`, `analytics.audit_log` |

</details>

## Run and test

```bash
# 1. Start PostgreSQL, Kafka, Schema Registry, Mailpit
./scripts/up.sh

# 2. Boot the API with virtual threads on http://localhost:8080
./gradlew :apps:api:bootRun

# 3. Run unit, ArchUnit, Spring Modulith, OpenAPI contract, and Testcontainers ITs
./gradlew :apps:api:test

# 4. Regenerate contracts/openapi/waitless-api.yaml after controller/DTO changes
./gradlew :apps:api:test --tests '*OpenApiContractIT' -Popenapi.update

# 5. Build the 512 MB production container from repo root
docker build -f apps/api/Dockerfile .
```

> [!TIP]
> Running against the cloud database/Kafka for diagnostics? Use
> [`scripts/api-against-cloud.sh`](../../scripts/api-against-cloud.sh) with your `.env` values.

---

<table width="100%">
  <tr>
    <td align="left" width="33%"><a href="../../README.md">← Previous: Repository Home</a></td>
    <td align="center" width="34%"><a href="../../README.md">⌂ Repository Home</a> · <a href="#top">↑ Back to top</a></td>
    <td align="right" width="33%"><a href="../web/README.md">Next: apps/web →</a></td>
  </tr>
</table>
