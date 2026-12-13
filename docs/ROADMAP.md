# Roadmap

Each phase ends with something that runs and can be shown. A phase is about one to three
evenings. Nothing moves to the next phase with failing tests.

## Prerequisites

Step by step in [Run it locally](en/LOCAL-DEV.md).

- [x] A container runtime for Kafka, PostgreSQL and Testcontainers.
- [x] JDK 25 and Node 24 through mise (`.mise.toml`), pnpm through corepack.

## Phase 0: foundation

- [x] Name, brand, logo, icon, tokens, brand book ([docs/brand](brand/))
- [x] Product, architecture, principles and decisions docs
- [x] Repository on GitHub, MIT license, README in English and Portuguese
- [x] `apps/api`: one Spring Boot app (Java + Kotlin), version catalog and `build-logic` conventions
- [x] `infra/compose.yaml` (local development only): Kafka (KRaft), Schema Registry, PostgreSQL, Mailpit, Grafana LGTM
- [x] Next.js app with tokens generated from `design/tokens.json`, fonts self-hosted, en + pt-BR
- [x] CI: one workflow per app, triggered by path

## Phase 1: the queue works (no login yet)

- [x] Domain: `Queue`, `Ticket` state machine, value objects, unit tests
- [x] Take a ticket (atomic numbering), call next (`SKIP LOCKED`), recall, served, no-show, cancel
- [x] Idempotency keys on commands
- [x] Concurrency tests against real PostgreSQL
- [x] REST API + OpenAPI → TypeScript types (`contracts/openapi`, checked against the code in CI)
- [x] Web: `/join/{code}`, `/t/{token}`, staff console behind a per-queue staff key

## Phase 2: real time and events

- [x] Avro contracts, Schema Registry, outbox (Modulith registry) relayed to Kafka
- [x] `realtime` (Kotlin): SSE per queue, snapshot + sequence, reconnects
- [x] TV board at `/display/{code}`
- [x] Playwright test with four devices: staff calls, TV and two phones update
- [x] Web deployed on Vercel
- [x] API on Render at `waitless-api.esdras.tech`, with Kafka and PostgreSQL on Aiven
- [x] **Demo milestone:** phone, laptop and TV in the same line, live, on the internet

## Phase 3: accounts and places

- [x] Sign up and sign in: magic link and Google
- [x] Organization, location, queues; onboarding in under two minutes
- [x] Staff invites and roles
- [x] Display pairing with a short code
- [x] Printable QR poster per queue

## Phase 4: notifications

- [x] `notifications` (Kotlin): "3 away" and "you're up" over Web Push
- [x] Retry topics and dead-letter topic, idempotent consumer
- [x] PWA with Serwist: precache, runtime caching, Background Sync, offline page ([Experience](en/EXPERIENCE.md)); sound, vibration and wake lock
- [x] Data retention job (first names and push subscriptions)

## Phase 5: the public face

- [x] Landing page in English and Portuguese
- [x] Public demo queue served by a bot
- [x] Social share images and app icons
- [x] SEO and use-case pages
- [x] `/docs`: engineering docs page

## Phase 6: measure and ship

- [x] `insights` (Kafka Streams): wait-time estimates from real service times
- [x] Cold-start optimization & status telemetry: Java 25 AOT Cache + Next.js 16.5 Go `route.go` (`/status` and SVG badges)
- [x] OpenTelemetry traces from the click, through Kafka, to every consumer (`-Ptracing`, local)
- [x] k6 load test and live delivery test: [results](../load/README.md) with date, machine and numbers
- [x] Web served at `lab.esdras.tech/waitless`

## Phase 7: real users

- [ ] One real place uses it
- [ ] Fix what they hit; write down what they asked for

## Later, only with a reason

Scala rewrite of `insights` as a learning exercise, Debezium CDC, Kubernetes and Helm, SMS and
WhatsApp, appointments.
