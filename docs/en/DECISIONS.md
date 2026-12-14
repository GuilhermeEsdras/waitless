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

## 10. Managed services for the stateful parts

**Decision:** the web on Vercel, the API as one Docker image on Render, Kafka (with Karapace
Schema Registry) and PostgreSQL as managed services on Aiven. At most 5 Kafka topics.
**Why:** brokers and databases are the hardest parts to run well; managed services bring TLS,
backups and upgrades without extra work, so effort goes into the product. The web needs no
server of its own, and a single container image keeps the API portable to any container host.
**Revisit when:** a real place needs an uptime promise.

## 11. Motion: CSS first, GSAP only on the landing

**Decision:** CSS keyframes, transitions, `@starting-style` and scroll-driven animations by
default; the Web Animations API for the one layout-like move in the app (the line stepping
forward); GSAP + ScrollTrigger only on the landing, loaded after first paint.
**Why:** the ticket page must stay under 60 KB of JavaScript on a cheap phone, while the landing
can afford one rich scroll story. See [Experience](EXPERIENCE.md).

## 12. One deployable: a modular monolith

**Decision:** all backend modules (`core`, `realtime`, `notifications`, `insights`) ship as one
Spring Boot app on Spring MVC with virtual threads (no WebFlux).
**Why:** one process is simpler to deploy, observe and reason about, and it fits in about
512 MB of RAM. Spring Modulith keeps the boundaries testable, and modules already talk through
Kafka, so a split later is a deployment change. Virtual threads make thousands of SSE
connections cheap without a second web stack.
**Revisit when:** one module needs to scale on its own (`realtime` first).

## 13. Staff key per queue until accounts exist

**Decision:** creating a queue returns a 128-bit staff key once (only its hash is stored). The
staff link carries it in the URL fragment, which browsers never send to a server, and the device
keeps it in local storage.
**Why:** it lets a real place try Waitless today, before sign-in (Phase 3), without storing a
secret we could leak. Ticket links use the same scheme, derived from the request's idempotency
key with an HMAC so a retry returns the same link.
**Revisit when:** accounts, roles and invites ship; the staff key then becomes a fallback or goes.
**Update:** with accounts (decision 14), a staff link is a fallback for queues made at `/new`. Queues
made by a signed-in owner have none; their team signs in.

## 14. Organizations, locations and roles that cover the whole organization

**Decision:** a signed-in owner creates an **organization** (the business) with a first
**location** in one step: the business name, plus an optional first queue. The location is named
after the business, and its language and time zone come from the browser, all editable later.
Queues belong to a location and take its time zone (when the day resets) and language (the
poster's words). A **membership** gives an account one role in the whole organization, every
location included. Staff commands accept either the queue's staff key or a session whose account
is a member; someone who is not a member gets "not found" for the organization's routes, never
"forbidden", so nobody learns which businesses exist.
**Why:** onboarding has to fit in two minutes, and a barbershop has one place and three people.
Per-location roles would add a screen nobody asked for yet.
**Revisit when:** a business with several locations needs staff limited to one of them.

## 15. Claiming a queue made before signing in

**Decision:** a queue made at `/new` lives in a guest organization (one with no members). An
owner claims it into one of their locations by presenting its **staff key**, the same secret that
already proves who runs it. The dashboard does this in one tap: it sends the staff keys this
device holds (`POST /api/me/queues/claimable`) and offers the ones no business has claimed. The
queue keeps its code, its tickets and their links; the staff key keeps working, so phones already
running the line don't stop on a busy day. The empty guest organization is deleted.
**Why:** the person who tried Waitless at `/new` and liked it should not lose their poster or
their line by signing up. A key the device already holds needs no email, code or support ticket.
**Alternatives rejected:** claiming by email (`/new` never asks for one), and copying the queue
into a new one (the printed poster would stop working).
**Revisit when:** someone needs to claim a queue from a device that never held its key; the
staff link (`/console/CODE#key=...`) opened on the new device covers that today.

## 16. Invites by email that sign the person in

**Decision:** owners and managers invite people by email. The invite carries a single-use secret
in the link's URL fragment and expires in 7 days; a new invite to the same address replaces the
old one. Opening the link shows the business and the role, and "Join" adds the membership and
signs that email's account in (creating it if needed). Managers can only bring in or remove
staff; only owners change roles; the last owner can't be removed or demoted.
**Why:** a barber added on a busy morning should be running the line in one tap, without a
separate sign-up. Receiving the email proves the address, exactly like a sign-in link does.
**Alternatives rejected:** shareable invite links (anyone holding one could join and sign in),
and a separate sign-up before accepting (one more email for no extra proof).
**Revisit when:** a business needs to invite people who have no email address.

## 17. TVs pair with a code on their own screen

**Decision:** a TV opens `/display`, gets a random token and a 6-character pairing code, and shows
the code. Staff type the code in the "TVs" tab of the queue's console. The TV's token then
reads which queue to show and nothing else; it lives in the TV's local storage, so a reload or a
power cut brings back the same board. The TV asks every 2 seconds while waiting and checks in once
a minute once paired, which is how it notices being unpaired. The console lists paired TVs with
when each was last seen, and unpairs them.
**Why:** a TV remote is a terrible keyboard, and a staff link on a TV in a waiting room would let
anyone who walks up to it call tickets. Typing six characters on a phone is fast, and the code is
shown, not sent, so nothing secret crosses the room.
**Alternatives rejected:** scanning a QR code on the TV with a phone (needs a camera flow in the
console for no gain), and opening `/display/{code}` (still works, but someone has to type a URL
with the remote).
**Revisit when:** one TV should rotate between several queues.

## 18. The poster speaks the queue's language

**Decision:** `/poster/{code}` prints in the language of the queue's location, whatever language the
person printing reads; the page's controls stay in their language. A queue made at `/new` has no
location, so its poster follows whoever prints it. Either can be switched before printing. Paper
defaults to Letter in the Americas that use it and A4 elsewhere, set through `@page` so the print
dialog picks it.
**Why:** the poster is read by the people in line, not by the owner. An English-speaking owner of
a Brazilian barbershop still needs a poster in Portuguese.
**Revisit when:** a location serves people in two languages and wants both on one sheet.

## 19. Go Route Handlers (`route.go`) for live status & SVG badges

**Decision:** Next.js 16.5 enables `experimental.goRoutes: true` so `apps/web/app/api/status/route.go`
and `apps/web/app/api/badge/[code]/route.go` run on Go 1.26 (`net/http`, compiled by Turbopack into a
native executable alongside `apps/web/internal/waitlessapi`). All business commands and SSE streams
still connect directly from the browser to the Spring Boot API.
**Why:** `/status` and embeddable README badges (`/waitless/api/badge/status`) need concurrent
backend probing, cold-start HTML interstitial detection, and lightweight SVG rendering without extra Node
overhead or proxy hops in the critical queue path.
**Alternatives rejected:** keeping those endpoints in Node.js `route.ts`, or adding a separate status microservice.
**Revisit when:** `experimental.goRoutes` changes contract or runtime support in a future Next.js release.

## 20. Java 25 AOT Cache in the API container

**Decision:** `apps/api/Dockerfile` runs a Java 25 Ahead-of-Time Cache training pass (`JEP 514`) during image
build (`-XX:AOTCacheOutput=/app/application.aot` with `-Dspring.context.exit=onRefresh` and matching GC/JIT flags)
and boots in production with `-XX:AOTCache=/app/application.aot`. The training heap is fixed at the production size
(`-Xmx358m`): a percentage would follow the build machine, and above 32 GB the JVM turns compressed oops off, so the
running API would reject the cache.
**Why:** Render Free hibernates idle containers after 15 minutes; pre-linking and caching JDK/Spring classes reduces
cold-start boot latency without changing application code or paying for extra RAM.
**Alternatives rejected:** GraalVM Native Image (adds Reflection/Avro/Kafka Streams configuration friction for a single repo).
**Revisit when:** the API moves to always-on hosting or Spring Boot replaces AOT training flags.

## 21. One tool per quality job, and stories that are tests

**Decision:** Prettier formats and Oxlint lints the web; Spotless (Palantir Java Format, ktlint) formats and Error
Prone checks the API; Redocly lints the OpenAPI contract; Knip finds unused code; commitlint checks messages; Lefthook
runs the quick ones as git hooks. Storybook documents the design system, and Vitest runs every story in a real browser
in both themes, with its interactions and accessibility checks.
**Why:** CI is the gate and the hooks only save a round trip, so both call the same commands. Lefthook handles Java,
Go and TypeScript from one file without a root `package.json`. Stories as tests mean the documentation cannot drift
from the components.
**Alternatives rejected:** ESLint (slower, and Oxlint covers the React, accessibility and Next.js rules used here),
Husky with lint-staged (Node only), detekt (no stable release for this Kotlin version yet), Stylelint (Prettier and the
tokens already cover the little handwritten CSS).
**Revisit when:** a rule we need exists only as an ESLint plugin.

## 22. Headless components under our own design

**Decision:** Base UI gives the staff screens their behavior (focus, keyboard, screen readers, positioning) for
dialogs, sheets, menus, selects, tabs and tooltips. Motion animates lists whose rows leave, Sonner shows toasts and
Phosphor draws the icons. All of it is wrapped in our own components, styled in `app/ui.css` from the design tokens, and
provided by `StaffShell` in the staff layouts. Customer pages (join and ticket) load none of it and use the browser's
own `<dialog>`.
**Why:** a correct menu or combobox is mostly behavior nobody sees, and that is the part worth borrowing. The look is
the part worth owning: the ticket, the ink block and the perforation come from the brand, not from a component kit. The
wrappers keep every library behind one file, so replacing one touches one place.
**Alternatives rejected:** shadcn/ui (copies a look we would undo), Radix (Base UI covers the combobox and the drawer
in one package), native `<select>` and `window.confirm` (cannot be styled, and the confirmation blocks the live updates
behind it), GSAP for product screens (scroll stories are its job, not list rows).
**Revisit when:** the browser's customizable `<select>` and `closedby` dialogs work everywhere we support.

## 23. Atomic Design, enforced by the linter

**Decision:** `components/` is split into atoms, molecules, organisms and templates, with the pages in `app/`. A level
imports itself and the levels below it, never one above, and Oxlint's `no-restricted-imports` fails the build when one
does. Storybook follows the same order and adds the real pages, which run on an example queue kept in memory.
**Why:** folders named after screens said where a component was first used, not what it depends on, so shared pieces
ended up importing from a screen. A level answers both, and a rule the linter checks survives a busy week. Pages as
stories catch what isolated components cannot: the first run found a long name overflowing the console's list, QR codes
without a name for screen readers, and a theme button that failed when pressed twice.
**Alternatives rejected:** folders by feature (good for the API's modules, but here most pieces serve several screens),
Mock Service Worker (a second service worker beside the product's own, for a handful of routes), one component package
in a workspace (nobody else installs it).
**Revisit when:** a second app needs these components.
