# Waitless: running it for free

Goal: zero monthly cost, no credit card on any service, nothing hosted at home, DNS kept at
Hostinger. Checked on 2026-12-06 against the owner's accounts (Vercel, Neon, Supabase through
their connectors) and the vendors' public pages. Free plans change: re-check before deploying.

## The plan

| Piece | Where | Free limit that matters | Our use |
|---|---|---|---|
| Web (landing, app shell) | **Vercel Hobby**, under `lab.esdras.tech/waitless` | 100 GB transfer, 1M edge requests, **4 h Active CPU** a month, shared by all projects | Static pages only: near zero CPU. No API or SSE through Vercel functions. |
| API (one Spring Boot app, Java + Kotlin) | **Render Free**, at `waitless-api.esdras.tech` | 750 instance hours a month per workspace, about 512 MB RAM, spins down after 15 min without traffic (up to 1 min to wake) | One service up all month; cron-job.org pings it every 10 min |
| Kafka + Schema Registry (Karapace) | **Aiven for Apache Kafka, Free** | 5 topics, 2 partitions, 3-day retention, single node, powered off after long inactivity | 2 topics of ours + 3 created by the app; the demo bot keeps it active |
| PostgreSQL | **Aiven for PostgreSQL, Free** | 1 GB storage, single node, few connections | Pool of 5 connections |
| Email (magic links) | **Resend Free** | 3,000 emails a month, **100 a day** | One email per staff sign-in |
| Push notifications | Web Push | Free | |
| Uptime ping and alert | **cron-job.org** | Free | One job every 10 minutes |
| DNS | **Hostinger** (unchanged) | | Two new subdomains: `waitless-api`, `mail` |
| Code, CI | GitHub public repository, Actions | Free for public repositories | Actions blocked by a billing lock on the account until it's fixed |

**Monthly cost: $0.** Rule: if a sign-up asks for a credit card, stop; never click Upgrade,
Developer tier, Starter or Pro.

## Why not something else

Checked in December 2026:

- **Oracle Cloud Always Free** needs a card, and sign-up failed. Dropped.
- **Hosting at home** (any machine plus a tunnel) was ruled out by the owner.
- **Koyeb** started asking for a card in February 2026; **Hugging Face** made Docker Spaces paid
  in July 2026; **Fly.io, Google Cloud, AWS and Azure** ask for a card.
- **Neon Free** gives 100 CU-hours a month per project. A pool that never closes keeps the
  database awake: 0.25 CU × 730 h = 182 CU-hours, so it would be **suspended after about 18
  days**. It stays as a fallback, like Supabase (1 active project of the 2 allowed).

## What the accounts check showed

- **Vercel:** Hobby, 12 projects in use (limit 200). The 4 h of Active CPU are shared with the
  Lab proxy and Ledgerly's Python API, so Waitless's API and real-time streams never go through
  a Vercel function. Hobby is non-commercial: if Waitless ever charges money, the web moves to
  Pro.
- **Neon:** Free, 2 projects. **Supabase:** 1 active, 4 paused. **Clerk:** not used.

## Living inside the free limits

- **One deployable.** Render Free keeps one service up all month, so every backend module ships
  in one Spring Boot app ([decision 12](DECISIONS.md)). No other free service on the same Render
  workspace: the 750 hours are shared.
- **512 MB of RAM.** `JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=70 -XX:+UseSerialGC
  -XX:TieredStopAtLevel=1 -Xss512k`, virtual threads, Kafka Streams with in-memory stores.
  If it still doesn't fit, `insights` is switched off in the free deploy by a property.
- **Sleeping.** cron-job.org calls `/actuator/health` every 10 minutes and emails on failure.
- **Kafka powering off.** The demo queue bot publishes every few minutes; if Aiven powers the
  service off anyway, it is restarted from the console.
- **5 topics.** `waitless.queue.events.v1`, `waitless.queue.stats.v1`, one Kafka Streams
  changelog, one retry topic, one dead-letter topic. No new topic without removing one.
- **Few connections.** Hikari `maximum-pool-size=5`. Spring Session cleanup runs hourly.

## Sources

- Render free instances: https://render.com/docs/free
- Aiven free plan: https://aiven.io/docs/platform/concepts/free-plan
- Aiven Kafka free tier: https://aiven.io/docs/products/kafka/free-tier/kafka-free-tier
- Vercel Hobby limits: https://vercel.com/docs/plans/hobby
- Neon plans: https://neon.com/docs/introduction/plans
- Resend pricing: https://resend.com/pricing
- Free hosting survey, September 2026: https://flaviocopes.com/hosting-free-tiers/
