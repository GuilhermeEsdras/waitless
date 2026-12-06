# LinkedIn, CV and GitHub

Rules: English, no AI angle, no web-performance numbers in posts, only facts that are true on
the day of posting. Everything in `[brackets]` must be replaced with real data or removed.

## Post 1: kickoff (optional, when Phase 2 works)

Post it only when the three-device demo runs, with a short video of it.

> Waiting isn't the problem. Standing there is.
>
> [Your real scene, only if true. For example: "My barbershop has no queue system. On Saturdays
> people sit on a bench for an hour, and some give up."] Big queue systems exist, but they're
> priced for banks, not for a barbershop with one chair and an old TV.
>
> So I'm building Waitless, a free virtual queue: you scan a QR code, get a ticket on your phone
> and leave. Your phone tells you how many are ahead and pings you when it's your turn. The
> barber calls the next one with a tap, and any TV becomes the "now serving" board.
>
> The video shows three devices in the same line: my phone takes a ticket, the laptop is the
> staff console, the TV updates when the next number is called.
>
> The simple product hides the fun part:
> → no ticket number issued twice, even when a crowd scans at once
> → two desks pressing "call next" together never get the same person
> → phones that sleep or lose signal catch up without missing anything
>
> Java and Spring Boot on the write side, Kafka carrying the events, Kotlin for the real-time
> and notification services, Next.js on the front end. Open source, link in the comments.
>
> Next step: putting it in a real place here in Campina Grande.

## Post 2: launch (Phase 7, with a real place)

Ask the place's permission before naming it or showing photos.

> [Place name] in Campina Grande has a new line. Nobody's standing in it.
>
> For [N weeks], [place] has used Waitless, a free virtual queue I built. Customers scan a QR
> code at the door, get a ticket on their phone and go get a coffee. When they're 3 away, the
> phone pings them.
>
> What I learned from real users that no test caught:
> → [real lesson 1, for example: half the customers never read the screen, so the "you're up"
> state had to be impossible to miss]
> → [real lesson 2]
> → [real lesson 3]
>
> Under the hood: Spring Boot and Kafka, with a transactional outbox so no event is lost,
> idempotent consumers so none is applied twice, and Server-Sent Events to keep every phone and
> the TV in sync. In a load test on [machine], it handled [N] tickets per second with p95
> [N] ms, with zero duplicate numbers. [only if measured]
>
> It's free and open source. If you know a place that still runs its line on paper, send them
> the link.

## Post 3: a technical deep dive (any time after Phase 2)

One idea per post works best. Good topics, each with a small diagram:

- "Two desks, one ticket: how `FOR UPDATE SKIP LOCKED` keeps a queue fair"
- "Why my Kafka topic is keyed by queue, not by event type"
- "The outbox pattern, without writing an outbox"
- "Snapshot + sequence: keeping a TV and 40 phones in sync on bad Wi-Fi"

## CV entry (only after Phase 2 is live)

**Waitless** · personal open-source project · [github.com/GuilhermeEsdras/waitless]
Free virtual queue for small businesses: customers take a ticket by QR code and get notified on
their phone; staff call tickets from their phone; any TV shows the board.
- Event-driven backend: Java and Spring Boot (Spring Modulith) as the single writer, Kafka with
  Avro and Schema Registry, Kotlin services for Server-Sent Events and Web Push.
- Correctness under concurrency: atomic ticket numbering and `SKIP LOCKED` calls in PostgreSQL,
  idempotency keys, transactional outbox, idempotent consumers; tested with Testcontainers.
- Next.js PWA in English and Portuguese; end-to-end tests with three simultaneous devices in
  Playwright.

Portuguese CV: same structure, "projeto pessoal de código aberto", technical terms in English.

## LinkedIn "Projects" section

- **Name:** Waitless
- **Description:** A free, open-source virtual queue for small places. People scan a QR code,
  get a ticket on their phone and leave the line; staff call the next ticket with a tap and any
  TV becomes the board. Built with Java, Spring Boot, Kafka, Kotlin and Next.js.
- **Skills:** Apache Kafka, Spring Boot, Java, Kotlin, PostgreSQL, Next.js, Event-Driven
  Architecture

## GitHub

- **Description:** Leave the line. Keep your place. A free virtual queue: QR code tickets, live
  updates, a TV board. Java, Spring Boot, Kafka, Kotlin, Next.js.
- **Topics:** `virtual-queue`, `queue-management`, `kafka`, `spring-boot`, `spring-modulith`,
  `kotlin`, `java`, `event-driven`, `server-sent-events`, `nextjs`, `pwa`, `open-source`
- **Social preview:** `docs/brand/assets/og.en.png`
