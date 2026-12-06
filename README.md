<p align="center">
  <img src="docs/brand/assets/og.en.png" alt="Waitless: leave the line, keep your place. A free virtual queue for barbershops, clinics and community events." width="100%">
</p>

<p align="center">
  <strong>English</strong> · <a href="README.pt-BR.md">Português (Brasil)</a>
</p>

# Waitless

**Leave the line. Keep your place.**

A free, open-source virtual queue for small places: barbershops, health clinics, food banks,
food trucks. People scan a QR code, get a ticket on their phone and go about their day. The
phone tells them how many are ahead and pings them when it's their turn. Staff call the next
ticket with one tap, and any TV with a browser becomes the "now serving" board.

> [!NOTE]
> Work in progress, built in phases ([roadmap](docs/ROADMAP.md)). Working today: create a queue,
> take a ticket from a QR code, call the next one from a phone, a live TV board, and a public demo
> line served by a bot. Accounts and push notifications come next.

## Run it locally

Needs a container runtime, JDK 25 and Node 24 with pnpm ([setup](docs/en/SETUP.md)).

```bash
docker compose -f infra/compose.yaml up -d postgres kafka schema-registry
./gradlew :apps:api:bootRun            # API on http://localhost:8080
pnpm --dir apps/web install && pnpm --dir apps/web dev   # http://localhost:3000/waitless
./gradlew :apps:api:test               # unit, architecture and Testcontainers tests
```

## Why it's interesting to build

The product is simple. Keeping it correct is not:

- **No ticket number issued twice, no gaps**, with hundreds of people scanning at once.
- **Two desks pressing "call next" together never get the same ticket** (`FOR UPDATE SKIP LOCKED`).
- **Phones, a TV and staff consoles stay in sync** over flaky mobile networks, after sleeps and
  reconnects (snapshot + event stream with a per-queue sequence).
- **Events are never lost and never duplicated in effect** (transactional outbox, idempotent
  consumers).

## How it fits together

```mermaid
flowchart LR
  D[Phones · TV · staff] -->|REST| C[core<br/>Java · Spring Modulith]
  C -->|outbox| K{{Kafka}}
  K --> R[realtime<br/>Kotlin · SSE] --> D
  K --> N[notifications<br/>Kotlin · Web Push] --> D
  K --> I[insights<br/>Kafka Streams]
  C --> P[(PostgreSQL)]
```

More in [Architecture](docs/en/ARCHITECTURE.md).

## Stack

| Layer | Tech |
|---|---|
| Write side | Java (LTS), Spring Boot, Spring Modulith, Spring Security, PostgreSQL |
| Events | Apache Kafka (KRaft), Avro, Schema Registry |
| Real time | Kotlin, Spring MVC on virtual threads, coroutines, Server-Sent Events |
| Notifications | Kotlin, Spring Kafka (retry topics, dead-letter topic), Web Push |
| Stream processing | Kafka Streams |
| Web | Next.js, TypeScript, Tailwind CSS, next-intl (English and Brazilian Portuguese), PWA |
| Quality | JUnit 5, Testcontainers, ArchUnit, Vitest, Playwright, k6 |
| Operations | Docker, OpenTelemetry, Grafana; Render, Aiven and Vercel free plans |

## Docs

- [Product](docs/en/PRODUCT.md): who it's for, the MVP, what's left out and why
- [Architecture](docs/en/ARCHITECTURE.md): services, events, concurrency, real time
- [Engineering principles](docs/en/ENGINEERING-PRINCIPLES.md): SSOT, DRY, SOLID, KISS, YAGNI, with the files where they apply
- [Experience](docs/en/EXPERIENCE.md): motion, performance budget, PWA and caching
- [Costs](docs/en/COSTS.md): running it for $0, with the free-tier limits that shape the design
- [Setup](docs/en/SETUP.md): tools, accounts and secrets needed to build and run it
- [Decisions](docs/en/DECISIONS.md) and [Roadmap](docs/ROADMAP.md)
- [Brand](docs/brand/BRAND.md) and the [brand book](docs/brand/index.html)

## License

[MIT](LICENSE). Built by [Guilherme Esdras](https://developer.esdras.tech).
