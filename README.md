<p align="center">
  <a href="https://lab.esdras.tech/waitless">
    <img src="docs/brand/assets/og.en.png" alt="Waitless: leave the line, keep your place. A virtual queue for barbershops, clinics and community events." width="100%">
  </a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/assets/lockup-dark.svg">
    <img src="docs/brand/assets/lockup.svg" alt="Waitless" height="44">
  </picture>
</p>

<h3 align="center">Leave the line. Keep your place.</h3>

<p align="center">
  An open-source virtual queue for small places.<br>
  A QR ticket on the phone, one tap to call the next one, and any TV as the board.
</p>

<p align="center">
  <a href="https://lab.esdras.tech/waitless"><img alt="Open the app" src="https://img.shields.io/badge/Open_the_app-2f4ae0?style=for-the-badge&logoColor=white"></a>
  <a href="https://lab.esdras.tech/waitless/join/DEMO42"><img alt="Try the demo line" src="https://img.shields.io/badge/Try_the_demo_line-0e1525?style=for-the-badge"></a>
  <a href="docs/en/LOCAL-DEV.md"><img alt="Run it locally" src="https://img.shields.io/badge/Run_it_locally-f8f9fb?style=for-the-badge&labelColor=f8f9fb&color=f8f9fb&logoColor=0e1525"></a>
</p>

<p align="center">
  <img alt="Java 25" src="https://img.shields.io/badge/Java-25-E76F00?logo=openjdk&logoColor=white">
  <img alt="Spring Boot 4.2" src="https://img.shields.io/badge/Spring_Boot-4.2-6DB33F?logo=springboot&logoColor=white">
  <img alt="Kotlin 2.5" src="https://img.shields.io/badge/Kotlin-2.5-7F52FF?logo=kotlin&logoColor=white">
  <img alt="Apache Kafka" src="https://img.shields.io/badge/Apache_Kafka-4-231F20?logo=apachekafka&logoColor=white">
  <img alt="PostgreSQL 18" src="https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-2f4ae0"></a>
</p>

<p align="center">
  <strong>English</strong> · <a href="README.pt-BR.md">Português (Brasil)</a>
</p>

---

## What it is

People scan a QR code, get a ticket on their phone and go about their day. The phone shows how
many are ahead and tells them when it's their turn. Staff call the next ticket with one tap from
any phone or laptop, and any TV with a browser becomes the "now serving" board. No app to install,
no account for customers, no hardware to buy.

Made for small places that run a line every day: barbershops, health clinics, food banks, food
trucks, community events.

## Screenshots

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/en/join.png" alt="Join the line from a QR code" width="240"><br><sub><b>Join</b>: scan, type a first name if you want, take a ticket</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/en/ticket-waiting.png" alt="Ticket waiting with people ahead" width="240"><br><sub><b>Wait anywhere</b>: the ticket updates live</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/en/ticket-called.png" alt="Your turn screen" width="240"><br><sub><b>Your turn</b>: the screen turns blue, vibrates and chimes</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/en/console.png" alt="Staff console"><br><sub><b>Staff console</b>: call next, call again, served, missed</sub></td>
    <td align="center" width="50%"><img src="docs/screenshots/en/display.png" alt="TV board"><br><sub><b>TV board</b>: now serving, next up and a QR code to join</sub></td>
  </tr>
</table>

<p align="center"><img src="docs/screenshots/en/landing.png" alt="Landing page" width="85%"></p>

## Working today

- [x] Create a queue in seconds, with a QR code, a staff link and a TV link
- [x] Take a ticket with no account; retries never create a second ticket
- [x] Call next, call again, served, missed, remove, walk-ins; pause, reopen and close the queue
- [x] Phones, staff consoles and TVs update in about a second over Server-Sent Events
- [x] A public demo line (`DEMO42`) served by a bot
- [x] An end-to-end test drives a staff laptop, a TV and two phones at once, with no page reloads
- [x] English and Brazilian Portuguese, light and dark themes
- [ ] Accounts, places and staff invites ([roadmap](docs/ROADMAP.md), phase 3)
- [ ] Push notifications and an installable app (phase 4)

## Why it's interesting to build

The product is simple. Keeping it correct is not:

| Problem | How Waitless solves it |
|---|---|
| Hundreds of people scan at once | Ticket numbers come from one atomic `INSERT ... ON CONFLICT DO UPDATE ... RETURNING`: no duplicates, no gaps |
| Two desks press **Call next** together | `SELECT ... FOR UPDATE SKIP LOCKED`: each desk gets a different ticket, nobody waits on a lock |
| Flaky mobile networks retry requests | Idempotency keys on every command; the same key returns the same ticket |
| Phones sleep, reconnect, miss events | A snapshot plus an event stream with a per-queue `sequence`; consumers skip what they already applied |
| An event must never be lost or applied twice | Transactional outbox (Spring Modulith) relayed to Kafka with Avro contracts |

## How it fits together

```mermaid
flowchart LR
  D[Phones · TV · staff] -->|REST| C[core<br/>Java · Spring Modulith]
  C -->|outbox| K{{Kafka · Avro}}
  K --> R[realtime<br/>Kotlin · SSE] -->|live updates| D
  C --> P[(PostgreSQL)]
  K -.-> N[notifications<br/>Kotlin · Web Push<br/><i>phase 4</i>]
  K -.-> I[insights<br/>Kafka Streams<br/><i>phase 6</i>]
```

One Spring Boot deployable (a modular monolith whose module boundaries are verified by Spring
Modulith and ArchUnit), hexagonal inside each module. More in
[Architecture](docs/en/ARCHITECTURE.md) and [Decisions](docs/en/DECISIONS.md).

## Stack

| Layer | Tech |
|---|---|
| Write side | Java 25, Spring Boot 4.2, Spring Modulith, JdbcClient, Flyway, PostgreSQL |
| Events | Apache Kafka (KRaft), Avro, Schema Registry (Karapace in the cloud) |
| Real time | Kotlin, Spring MVC on virtual threads, Server-Sent Events |
| Web | Next.js 16, React 19, TypeScript, Tailwind CSS 4, next-intl |
| Quality | JUnit 5, Testcontainers (real PostgreSQL and Kafka), ArchUnit, Spring Modulith tests, Playwright |
| Delivery | Docker, Vercel (web), Render (API), Aiven (managed Kafka and PostgreSQL) |

## Run it locally

Needs a container runtime, [mise](https://mise.jdx.dev) (installs JDK 25 and Node 24) and pnpm.

```bash
git clone https://github.com/GuilhermeEsdras/waitless.git && cd waitless
scripts/up.sh                         # containers, toolchain, web dependencies
./gradlew :apps:api:bootRun           # API  → http://localhost:8080
pnpm --dir apps/web dev               # web  → http://localhost:3000/waitless
```

| Guide | What's in it |
|---|---|
| [Run locally and test on several devices](docs/en/LOCAL-DEV.md) | Step by step, files to create, two or more phones on your Wi-Fi, what to check |

Free disk space when you're not using it: `scripts/sleep.sh` stops everything,
`scripts/clean.sh` removes what can be rebuilt (it goes to the Trash).

## Deployment

| Piece | Runs on | Notes |
|---|---|---|
| Web | Vercel | Next.js pages; API and SSE traffic go straight to the API, never through serverless functions |
| API | Render | One Docker image, about 512 MB of RAM, health check on `/actuator/health` |
| Kafka + Schema Registry | Aiven | TLS and SASL/SCRAM, Avro contracts checked by Karapace, at most 5 topics |
| PostgreSQL | Aiven | TLS, schema managed by Flyway |

## Project layout

```text
waitless
├── apps
│   ├── api                      Spring Boot 4 modular monolith (Java 25 + Kotlin)
│   │   └── src/main
│   │       ├── java/…/queueing     Queues and tickets: domain, use cases, adapters (hexagonal)
│   │       ├── java/…/organizations Who owns a queue
│   │       ├── kotlin/…/realtime   Kafka consumer and Server-Sent Events fan-out
│   │       └── resources/db        Flyway migrations
│   └── web                      Next.js 16: landing, join, ticket, staff console, TV board
│       ├── app                     One folder per screen (App Router)
│       ├── lib                     API client, SSE hook, local storage
│       └── messages                en and pt-BR copy
├── contracts/events             Avro schemas: the single source of truth for events
├── design/tokens.json           Colors, type, spacing and motion for the web and the brand
├── build-logic                  Gradle convention plugins (Spring app, Avro generation)
├── gradle/libs.versions.toml    Every dependency version, in one place
├── infra/compose.yaml           PostgreSQL, Kafka, Schema Registry and friends for local runs
├── scripts                      up, sleep, clean and deploy helpers
└── docs                         Product, architecture, decisions, guides, brand, screenshots
```

| Folder | Read this |
|---|---|
| `apps/api` | [apps/api/README.md](apps/api/README.md): modules, request flow, HTTP API, tests |
| `apps/web` | [apps/web/README.md](apps/web/README.md): screens, live updates, i18n, scripts |
| `contracts` | [contracts/README.md](contracts/README.md): the event, its fields, rules for changing it |
| `design` | [design/README.md](design/README.md): design tokens and how they reach the CSS |
| `build-logic` | [build-logic/README.md](build-logic/README.md): Gradle conventions |
| `infra` | [infra/README.md](infra/README.md): local services and ports |
| `scripts` | [scripts/README.md](scripts/README.md): every helper and its options |
| `docs` | [docs/README.md](docs/README.md): what each document covers |

## Docs

| | English | Português |
|---|---|---|
| Run locally, test on devices | [LOCAL-DEV](docs/en/LOCAL-DEV.md) | [LOCAL-DEV](docs/pt-BR/LOCAL-DEV.md) |
| Product | [PRODUCT](docs/en/PRODUCT.md) | |
| Architecture | [ARCHITECTURE](docs/en/ARCHITECTURE.md) | |
| Engineering principles | [ENGINEERING-PRINCIPLES](docs/en/ENGINEERING-PRINCIPLES.md) | |
| Experience and motion | [EXPERIENCE](docs/en/EXPERIENCE.md) | |
| Decisions | [DECISIONS](docs/en/DECISIONS.md) | |
| Roadmap | [ROADMAP](docs/ROADMAP.md) | |
| Brand | [BRAND](docs/brand/BRAND.md), [brand book](docs/brand/index.html) | |

## License

[MIT](LICENSE). Built by [Guilherme Esdras](https://developer.esdras.tech).

<p align="center">
  <img src="docs/brand/assets/icon.svg" alt="" width="40"><br>
  <sub>Leave the line. Keep your place.</sub>
</p>
