# Roadmap

Each phase ends with something that runs and can be shown. A phase is about one to three
evenings. Nothing moves to the next phase with failing tests.

## Prerequisites (on the Mac)

Step by step in [Setup](en/SETUP.md).

- [ ] A container runtime for Kafka, PostgreSQL and Testcontainers (Docker Desktop, OrbStack or
      Colima). Docker is not installed today.
- [ ] JDK (latest LTS) via a version manager, Node LTS, pnpm.
- [ ] Aiven (Kafka Free, PostgreSQL Free), Render (Free) and cron-job.org accounts before the
      first online demo; no credit card anywhere.
- [ ] GitHub Actions unblocked on the account (billing lock reported since 2026-12-02), or CI
      only runs locally until then.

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
- [ ] REST API + OpenAPI → TypeScript types (REST done; types are hand-written in `apps/web/lib/api.ts` until the OpenAPI export lands)
- [x] Web: `/join/{code}`, `/t/{token}`, staff console behind a per-queue staff key

## Phase 2: real time and events

- [x] Avro contracts, Schema Registry, outbox (Modulith registry) relayed to Kafka
- [x] `realtime` (Kotlin): SSE per queue, snapshot + sequence, reconnects
- [x] TV board at `/display/{code}`
- [ ] Playwright test with three devices: staff calls, TV and phone update
- [ ] First free deploy: Aiven (Kafka, PostgreSQL), Render (`waitless-api`), CNAME at Hostinger, cron-job.org ([Setup](en/SETUP.md))
- [ ] **Demo milestone:** phone, laptop and TV in the same line, live, on the internet

## Phase 3: accounts and places

- [ ] Sign up and sign in: magic link and Google
- [ ] Organization, location, queues; onboarding in under two minutes
- [ ] Staff invites and roles
- [ ] Display pairing with a short code
- [ ] Printable QR poster per queue

## Phase 4: notifications

- [ ] `notifications` (Kotlin): "3 away" and "you're up" over Web Push
- [ ] Retry topics and dead-letter topic, idempotent consumer
- [ ] PWA with Serwist: precache, runtime caching, Background Sync, offline page ([Experience](en/EXPERIENCE.md)); sound, vibration and wake lock
- [ ] Data retention job (first names and push subscriptions)

## Phase 5: the public face

- [ ] Landing page in English and Portuguese ([copy](marketing/LANDING-COPY.md))
- [ ] Public demo queue served by a bot
- [ ] SEO ([plan](marketing/SEO.md)), use-case pages, social images
- [ ] `/docs`: engineering docs page, like Ledgerly's

## Phase 6: measure and ship

- [ ] `insights` (Kafka Streams): wait-time estimates from real service times
- [ ] OpenTelemetry traces across services and Kafka
- [ ] k6 load test: results with date, machine and numbers, in the README
- [ ] Deployed for $0 ([Costs](en/COSTS.md)): web at `lab.esdras.tech/waitless`, API on Render, Kafka and PostgreSQL on Aiven

## Phase 7: real users

- [ ] One real place in Campina Grande uses it
- [ ] Fix what they hit; write down what they asked for
- [ ] LinkedIn launch post ([draft](marketing/LINKEDIN.md))

## Later, only with a reason

Scala rewrite of `insights` as a learning exercise, Debezium CDC, Kubernetes and Helm, SMS and
WhatsApp, appointments, paid plans.
