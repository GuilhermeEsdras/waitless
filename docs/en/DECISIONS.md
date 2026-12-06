# Waitless: decisions

Short records of choices that are expensive to change. Each one says what was decided, why, and
what would make us change it.

## 1. Modular monolith for the write side

**Decision:** `core` is one Spring Boot app split into Spring Modulith modules (`identity`,
`organizations`, `queueing`, `displays`).
**Why:** one transaction can create a ticket and record its event; there are no network calls
between modules; boundaries are still checked by a test.
**Revisit when:** a module needs a different scaling profile or release cadence.

## 2. One Kafka topic per aggregate, keyed by queue

**Decision:** all queue events go to `waitless.queue.events.v1` with key `queueId`.
**Why:** consumers need the events of one queue in order, whatever their type. Kafka only
guarantees order inside a partition.
**Revisit when:** a single queue produces more events than one partition handles (far beyond any
real place).

## 3. Outbox through Spring Modulith's event publication registry

**Decision:** domain events are stored in the business transaction and published to Kafka after
commit by Spring Modulith (`spring-modulith-events-kafka`).
**Why:** it's the transactional outbox pattern without writing and maintaining a relay. Delivery
is at least once; consumers are idempotent.
**Alternative kept in mind:** Debezium CDC on the outbox table, if publish latency or volume ever
needs it.

## 4. Avro + Schema Registry for events

**Decision:** event contracts are Avro schemas with `BACKWARD` compatibility.
**Why:** typed classes in Java and Kotlin from one source, and the registry stops a breaking
change before it reaches consumers.

## 5. SSE for real time

**Decision:** devices receive updates over Server-Sent Events; commands go over REST.
**Why:** one-way updates, automatic reconnect with `Last-Event-ID`, plain HTTP.
**Revisit when:** a feature needs the client to stream to the server (none planned).

## 6. Customers have no accounts

**Decision:** a ticket is a 128-bit random link; only its hash is stored.
**Why:** taking a ticket must take seconds, and the less personal data, the less risk (LGPD).

## 7. Ticket numbers from one atomic upsert, calls with SKIP LOCKED

**Decision:** see [Architecture: the two concurrency guarantees](ARCHITECTURE.md#the-two-concurrency-guarantees).
**Why:** correctness from the database's own guarantees, no distributed locks.

## 8. Web Push instead of SMS for the MVP

**Decision:** notifications use the Web Push standard (VAPID).
**Why:** free and works on Android browsers. On iPhone it requires adding the app to the home
screen (iOS 16.4 or later), so the ticket page also uses sound, vibration and a wake lock.
**Revisit when:** a real place reports missed customers because of it; SMS would then be the
first paid feature.

## 9. Kotlin for realtime and notifications, Java for core and insights

**Decision:** two JVM languages on purpose.
**Why:** coroutines and Flow fit long-lived connections and async I/O; Java fits the domain
model and Kafka Streams, where most examples and teams are. Both share the same Gradle
conventions.

## 10. Hosting at zero cost, no credit card

**Decision:** static web on Vercel Hobby, the API on Render Free, Kafka and PostgreSQL on Aiven's
free plans, DNS at Hostinger. Aiven's 5-topic limit caps the design at 5 topics.
**Why:** no provider runs JVM services 24/7 for free without a credit card; Oracle Always Free
was the first plan and was dropped (it needs a card and sign-up failed), and hosting at home was
ruled out. Vercel Hobby has only 4 h of Active CPU a month shared by every project, and Neon
Free suspends a database that never sleeps after about 18 days. Details in [Costs](COSTS.md).
**Revisit when:** Waitless charges money or a real place needs an uptime promise.

## 11. Motion: CSS first, Motion in the app, GSAP only on the landing

**Decision:** CSS transitions and View Transitions by default; Motion (`LazyMotion`) for springs
and layout animations in the app; GSAP + ScrollTrigger + SplitText only on the landing, loaded
after first paint.
**Why:** the ticket page must stay under 60 KB of JavaScript on a cheap phone, while the landing
can afford one rich scroll story. See [Experience](EXPERIENCE.md).

## 12. One deployable: a modular monolith

**Decision:** all backend modules (`core`, `realtime`, `notifications`, `insights`) ship as one
Spring Boot app on Spring MVC with virtual threads (no WebFlux).
**Why:** Render Free keeps one service up all month (750 instance hours per workspace) with about
512 MB of RAM. Spring Modulith keeps the boundaries testable, and modules already talk through
Kafka, so a split later is a deployment change. Virtual threads make thousands of SSE
connections cheap without a second web stack.
**Revisit when:** there is a budget, or one module needs to scale on its own (`realtime` first).

## 13. Staff key per queue until accounts exist

**Decision:** creating a queue returns a 128-bit staff key once (only its hash is stored). The
staff link carries it in the URL fragment, which browsers never send to a server, and the device
keeps it in local storage.
**Why:** it lets a real place try Waitless today, before sign-in (Phase 3), without storing a
secret we could leak. Ticket links use the same scheme, derived from the request's idempotency
key with an HMAC so a retry returns the same link.
**Revisit when:** accounts, roles and invites ship; the staff key then becomes a fallback or goes.
