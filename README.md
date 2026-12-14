<a id="top"></a>

<p align="center">
  <a href="https://lab.esdras.tech/waitless">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://lab.esdras.tech/waitless/api/cover?theme=dark&amp;lang=en">
      <source media="(prefers-color-scheme: light)" srcset="https://lab.esdras.tech/waitless/api/cover?theme=light&amp;lang=en">
      <img src="https://lab.esdras.tech/waitless/api/cover?theme=dark&amp;lang=en" alt="Waitless: leave the line, keep your place. A virtual queue for barbershops, clinics and community events." width="100%">
    </picture>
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
  <img alt="Go 1.26" src="https://img.shields.io/badge/Go-1.26-00ADD8?logo=go&logoColor=white">
  <img alt="Apache Kafka" src="https://img.shields.io/badge/Apache_Kafka-4-231F20?logo=apachekafka&logoColor=white">
  <img alt="PostgreSQL 18" src="https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16.5-000000?logo=nextdotjs&logoColor=white">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-2f4ae0"></a>
</p>

<p align="center">
  <a href="https://lab.esdras.tech/waitless/status"><img alt="API Status" src="https://lab.esdras.tech/waitless/api/badge/status"></a>
  <a href="https://lab.esdras.tech/waitless/join/DEMO42"><img alt="Demo Queue Live" src="https://lab.esdras.tech/waitless/api/badge/DEMO42"></a>
</p>

<p align="center">
  <strong>English</strong> · <a href="README.pt-BR.md">Português (Brasil)</a>
</p>

---

## Table of Contents

- [What it is](#what-it-is)
- [Screenshots](#screenshots)
- [Working today](#working-today)
- [Why it's interesting to build](#why-its-interesting-to-build)
- [How it fits together](#how-it-fits-together)
- [Stack](#stack)
- [Design system](#design-system)
- [Run it locally](#run-it-locally)
- [Deployment](#deployment)
- [Guided codebase tour](#guided-codebase-tour)
- [Docs](#docs)
- [License](#license)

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
  <tr>
    <td align="center" colspan="2"><img src="docs/screenshots/en/dashboard.png" alt="Dashboard"><br><sub><b>Dashboard</b>: every queue as a ticket, with who is waiting, who is at each desk and the last seven days</sub></td>
  </tr>
</table>

<p align="center"><img src="docs/screenshots/en/landing.png" alt="Landing page" width="85%"></p>

## Working today

- [x] Create a queue in seconds, with a QR code, a staff link and a TV link
- [x] Take a ticket with no account; retries never create a second ticket
- [x] Call next, call again, served, missed, remove, walk-ins; pause, reopen and close the queue
- [x] Phones, staff consoles and TVs update in about a second over Server-Sent Events (with live viewer count)
- [x] Accounts, places, location editing, pre-registered desks, staff roles and email invites ([roadmap](docs/ROADMAP.md), Phase 3)
- [x] Display pairing with short codes, printable QR posters (A4/Letter) and recent service activity
- [x] Web Push notifications ("3 away" and "your turn") with retry/DLT topics, installable Serwist PWA with offline page, Background Sync and LGPD data retention (Phase 4)
- [x] Accessible skeleton loaders on every backend-loading screen and branded 404/500 error pages
- [x] A public demo line (`DEMO42`) served by a bot
- [x] End-to-end Playwright suite driving staff laptops, TVs and customer phones, with no page reloads
- [x] English and Brazilian Portuguese, light and dark themes
- [x] SEO and use-case landing pages ([roadmap](docs/ROADMAP.md), Phase 5)
- [x] Wait-time `insights` via Kafka Streams (`EWMA` pace delivered over SSE) and Java 25 AOT Cache for faster API startup
- [x] Go 1.26 Route Handlers (`route.go`) inside Next.js 16.5 serving [`/status`](https://lab.esdras.tech/waitless/status) and live SVG badges
- [x] OpenTelemetry traces across Kafka, and [load tests](load/README.md): one call reaches 1,000 open screens in 58 ms (p95, on one laptop)

## Why it's interesting to build

The product is simple. Keeping it correct is not:

| Problem | How Waitless solves it |
|---|---|
| Hundreds of people scan at once | Ticket numbers come from one atomic `INSERT ... ON CONFLICT DO UPDATE ... RETURNING`: no duplicates, no gaps |
| Two desks press **Call next** together | `SELECT ... FOR UPDATE SKIP LOCKED`: each desk gets a different ticket, nobody waits on a lock |
| Flaky mobile networks retry requests | Idempotency keys on every command; the same key returns the same ticket |
| Phones sleep, reconnect, miss events | A snapshot plus an event stream with a per-queue `sequence`; consumers skip what they already applied |
| An event must never be lost or applied twice | Transactional outbox (Spring Modulith) relayed to Kafka with Avro contracts |
| Slow push gateways must never block staff | Dedicated `notifications` consumer with single retry topic and DLT |

## How it fits together

```mermaid
flowchart LR
  D["Phones · TV · Staff"] -->|REST| C["core<br/>Java · Spring Modulith"]
  C -->|outbox| K{{"Kafka · Avro"}}
  K --> R["realtime<br/>Kotlin · SSE"] -->|live updates| D
  K --> N["notifications<br/>Kotlin · Web Push"] -->|push| D
  C --> P[(PostgreSQL)]
  K --> I["insights<br/>Kafka Streams"]
  I -->|queue.stats| K
```

One Spring Boot deployable (a modular monolith whose module boundaries are verified by Spring
Modulith and ArchUnit), hexagonal inside each module. More in
[Architecture](docs/en/ARCHITECTURE.md) and [Decisions](docs/en/DECISIONS.md).

<details>
<summary>How the live SVG cover and badges work</summary>

The animated banner at the top and the status badges below it are generated on demand by **Go 1.26 Route Handlers (`route.go`)** running alongside Next.js 16.5 on Vercel:

- [`GET /api/cover`](apps/web/app/api/cover/route.go) checks the live `DEMO42` queue and `/actuator/health` in parallel using goroutines, then returns a pure SVG animated with CSS `@keyframes` (no JavaScript, cached for 30s at the edge).
- [`GET /api/badge/[code]`](apps/web/app/api/badge/[code]/route.go) reuses the same Go code to serve the live `status` and `DEMO42` SVG badges.

</details>

## Stack

<p>
  <img alt="Java 25" src="https://img.shields.io/badge/Java_25-E76F00?style=flat-square&logo=openjdk&logoColor=white">
  <img alt="Spring Boot 4.2" src="https://img.shields.io/badge/Spring_Boot_4.2-6DB33F?style=flat-square&logo=springboot&logoColor=white">
  <img alt="Kotlin 2.5" src="https://img.shields.io/badge/Kotlin_2.5-7F52FF?style=flat-square&logo=kotlin&logoColor=white">
  <img alt="Apache Kafka 4" src="https://img.shields.io/badge/Apache_Kafka_4-231F20?style=flat-square&logo=apachekafka&logoColor=white">
  <img alt="PostgreSQL 18" src="https://img.shields.io/badge/PostgreSQL_18-4169E1?style=flat-square&logo=postgresql&logoColor=white">
  <img alt="Flyway" src="https://img.shields.io/badge/Flyway-CC0200?style=flat-square&logo=flyway&logoColor=white">
  <img alt="Next.js 16.5" src="https://img.shields.io/badge/Next.js_16.5-000000?style=flat-square&logo=nextdotjs&logoColor=white">
  <img alt="Go 1.26" src="https://img.shields.io/badge/Go_1.26-00ADD8?style=flat-square&logo=go&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React_19-149ECA?style=flat-square&logo=react&logoColor=white">
  <img alt="TypeScript 5.9" src="https://img.shields.io/badge/TypeScript_5.9-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white">
  <img alt="Base UI" src="https://img.shields.io/badge/Base_UI-000000?style=flat-square">
  <img alt="Motion" src="https://img.shields.io/badge/Motion-FFF312?style=flat-square&logo=framer&logoColor=black">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white">
  <img alt="Serwist PWA" src="https://img.shields.io/badge/Serwist_PWA-5A0FC8?style=flat-square&logo=pwa&logoColor=white">
  <img alt="Playwright" src="https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white">
  <img alt="Vercel" src="https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white">
  <img alt="Render" src="https://img.shields.io/badge/Render-000000?style=flat-square&logo=render&logoColor=white">
  <img alt="Aiven" src="https://img.shields.io/badge/Aiven-FF3554?style=flat-square&logo=aiven&logoColor=white">
</p>

| Layer | Tech |
|---|---|
| Write side | Java 25, Spring Boot 4.2, Spring Modulith, JdbcClient, Flyway, PostgreSQL |
| Events | Apache Kafka 4 (KRaft), Avro, Schema Registry (Karapace in the cloud) |
| Real time & push | Kotlin 2.5, Spring MVC on virtual threads, Server-Sent Events, Web Push (VAPID) |
| Web & PWA | Next.js 16.5 (Node + Go 1.26 `route.go`), React 19, TypeScript, Tailwind CSS 4, Base UI, Motion, next-intl, Serwist, Three.js, GSAP |
| Quality | JUnit 5, Testcontainers (real PostgreSQL and Kafka), ArchUnit, Spring Modulith tests, Playwright, Vitest, Storybook, Oxlint, Error Prone |
| Delivery | Docker, Vercel (web), Render (API), Aiven (managed Kafka and PostgreSQL) |

## Design system

<a href="https://lab.esdras.tech/waitless/design-system/index.html">
  <img src="apps/web/.storybook/static/cover.en.png" alt="Waitless design system: a button, a ticket, a console, a page outline and a whole screen standing in line, each bigger than the one before." width="100%">
</a>

**[Open the live design system →](https://lab.esdras.tech/waitless/design-system/index.html)**

Every part of every screen, organized with [Atomic Design](https://atomicdesign.bradfrost.com) and running live with
the product's own code. Switch the theme or the language and everything follows, the Storybook frame included.

| Level | What it is | May use |
|---|---|---|
| [Atoms](apps/web/components/atoms) | A button, a dot, the mark | Other atoms |
| [Molecules](apps/web/components/molecules) | A ticket, a field, a menu | Atoms and molecules |
| [Organisms](apps/web/components/organisms) | The console's stage, a queue card | Everything above |
| [Templates](apps/web/components/templates) | A page's structure, before its content | Everything above |
| [Pages](apps/web/app) | The real screens | Everything |

The linter refuses an import that climbs a level. Every story is also a test: it opens in a real browser in two themes
and two languages, its interactions run, and an accessibility problem fails the build. The pages run on an example
barbershop kept in memory, so calling the next person works right there
([how it is built](apps/web/README.md#design-system)).

## Run it locally

Needs a container runtime, [mise](https://mise.jdx.dev) (installs JDK 25, Node 24, and Go 1.26) and pnpm.

```bash
git clone https://github.com/GuilhermeEsdras/waitless.git && cd waitless
scripts/up.sh                         # containers, toolchain, web dependencies
./gradlew :apps:api:bootRun           # API  -> http://localhost:8080
pnpm --dir apps/web dev               # web  -> http://localhost:3000/waitless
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
| PostgreSQL | Aiven | TLS, schemas managed by Flyway (`core`, `notifications`) |

## Guided codebase tour

Every major directory has an interconnected README with architecture diagrams, reference tables and
Next / Previous navigation. Start at Step 1 or jump directly to any stop:

> **[Start the codebase tour: `apps/api` →](apps/api/README.md)**

| Step | Directory | Role | Inside the README |
|---|---|---|---|
| 1 of 8 | [`apps/api`](apps/api/README.md) | Backend monolith | Spring Modulith modules, command flow, HTTP API, Flyway `V1..V8`, Kafka topics |
| 2 of 8 | [`apps/web`](apps/web/README.md) | Frontend & PWA | App Router screens, SSE hook, Serwist service worker, i18n, Playwright E2E |
| 3 of 8 | [`contracts`](contracts/README.md) | System SSOT | Avro `QueueEvent` schema, OpenAPI 3.1 contract, evolution and drift rules |
| 4 of 8 | [`design`](design/README.md) | Design system | `tokens.json` palette, typography, spacing, motion and CSS generation |
| 5 of 8 | [`build-logic`](build-logic/README.md) | Build & CI | Gradle convention plugins, version catalog and GitHub Actions workflows |
| 6 of 8 | [`infra`](infra/README.md) | Local services | Docker Compose stack (PostgreSQL, Kafka, Schema Registry, Mailpit, Grafana LGTM) |
| 7 of 8 | [`scripts`](scripts/README.md) | Developer loop | `up`, `sleep`, `clean`, cloud-backed dev and Render env scripts |
| 8 of 8 | [`docs`](docs/README.md) | Knowledge base | Product, architecture, ADRs, brand book, guides and screenshots |

<details>
<summary>Expand full repository tree</summary>

```text
waitless
├── .github/workflows          CI pipelines: api, web and full-stack Playwright e2e
├── apps
│   ├── api                    Spring Boot 4 modular monolith (Java 25 + Kotlin 2.5)
│   │   └── src/main
│   │       ├── java/.../identity        Accounts, magic link, Google OAuth2, sessions
│   │       ├── java/.../organizations   Organizations, locations, team roles and invites
│   │       ├── java/.../queueing        Queues, tickets, desks, displays, outbox relay, retention
│   │       ├── java/.../insights        Kafka Streams EWMA wait-time topology and state store
│   │       ├── kotlin/.../realtime      Kafka consumer, live viewer presence, SSE fan-out
│   │       ├── kotlin/.../notifications Kafka consumer with retry/DLT and Web Push (VAPID)
│   │       └── resources/db/migration   Flyway migrations V1 through V10
│   └── web                    Next.js 16.5 App Router (TypeScript + Go 1.26 route.go) + Serwist PWA
│       ├── app                Screens, status page, offline/error views, Go status & SVG badge routes
│       ├── internal/waitlessapi Shared Go probing and SVG badge rendering package
│       ├── components         Header, skeletons, console, display, places and landing motion
│       ├── worker             Service worker source (precache, Background Sync, Web Push)
│       ├── lib                Typed API client, SSE hook, theme, local storage
│       ├── messages           en.json and pt-BR.json copy
│       └── e2e                Multi-device Playwright specs
├── contracts                  Avro QueueEvent schema and OpenAPI 3.1 contract
├── design                     Single-source design tokens (tokens.json)
├── build-logic                Gradle convention plugins (spring-app, avro)
├── gradle                     Version catalog (libs.versions.toml) and wrapper
├── infra                      Docker Compose stack for local runs
├── scripts                    Daily dev and deployment helpers
└── docs                       Product, architecture, decisions, guides, brand, screenshots
```

</details>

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
  <sub>Leave the line. Keep your place.</sub><br><br>
  <a href="#top">↑ Back to top</a>
</p>
