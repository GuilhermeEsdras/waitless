# Waitless: product

> Leave the line. Keep your place.

## The problem

Small places still run their line with paper, memory or shouting:

- A **barbershop** on a Saturday: eight people sit for an hour, two give up and leave.
- A **health clinic** at 7 a.m.: people arrive at dawn to "hold a spot", then wait standing.
- A **food bank or church event**: a line under the sun, and nobody knows how long it will take.
- A **food truck**: the crowd blocks the sidewalk and orders get mixed up.

Commercial queue systems exist, but they are priced for banks and chains: per-seat plans, a
dispenser machine, a sales call. The barber has a phone and maybe an old TV.

## The idea

A **virtual queue** that runs on what people already have:

1. The place prints a **QR poster** (Waitless generates it).
2. A customer scans it and **gets a ticket on their phone**. No app, no account.
3. They **leave the line**: get a coffee, wait in the car, go home if they live nearby.
4. The phone tells them **how many are ahead** and pings them when they're **3 away** and when
   it's **their turn**.
5. The staff member **calls the next ticket** with one tap from their phone, and the **TV board**
   (any browser) shows the number.

## Who uses it

| Person | Device | Their one job |
|---|---|---|
| **Customer** | Any phone with a browser | Take a ticket, leave, come back on time |
| **Staff** | Their own phone or a tablet | Call the next ticket, mark served or no-show |
| **Owner** | Phone or laptop | Create the place and its queues, invite staff, print the poster |
| **The room** | A TV or monitor with a browser | Show who's being called and who's next |

Every flow is designed for **one hand, a weak signal and zero training**.

## Scope

### MVP

- **Sign up** as a business: email magic link or Google. Setting up takes two fields (the
  business name and a first queue); a location named after the business, its language and its
  time zone come with sensible defaults. Add more queues (for example "A: Haircut" and
  "B: Beard") and more locations from the dashboard at `/app`. A queue made at `/new` before
  signing in joins the business in one tap, keeping its code and poster.
- **Invite the team** by email from `/app/team`, with three roles across the whole business:
  owner (everything), manager (places, queues and staff) and staff (runs the queues). The link
  works once, expires in 7 days and signs the person in, so joining takes one tap.
- **QR poster** per queue at `/poster/{code}`: one sheet on A4 or Letter (picked from the
  region, switchable), in the queue's language (its location's) with three short "how it works"
  steps, the code and a typeable address for phones without a camera.
- **Join** at `/join/{code}`: optional first name, take a ticket (idempotent, one active ticket
  per device per queue).
- **Live ticket** at `/t/{token}`: number, people ahead, estimated wait, "I'm on my way"
  and "Leave the line".
- **Staff console**: call next (several desks at the same time, never the same ticket twice),
  recall, served, no-show, pause or close the queue, add a walk-in by name for people without a
  smartphone.
- **TV board** at `/display`: paired with a 6-character code, so the TV needs no login.
- **Notifications**: Web Push when you're 3 away and when you're called. On the open page,
  sound and vibration plus a screen wake lock.
- **Languages**: English and Brazilian Portuguese, picked from the browser and switchable.
- **Public demo queue** on the landing page, served by a bot, so anyone can try it with
  two devices in thirty seconds.

### Android pilot in development

The optional [React Native client](../../apps/mobile/README.md) uses the same posters and API.
Its first milestone is a demo ticket on a physical device with foreground updates. Customers
without the app can still join instantly in the browser.

### Next

- **Wait-time estimates** learned from each queue's real service times.
- **Simple insights** for the owner: busiest hours and average wait per day.
- **Appointments mixed with walk-ins.**

### Not now (YAGNI)

These are left out on purpose, and each would need a real user asking for it:

- SMS and WhatsApp notifications (each message goes through an outside provider)
- Multi-language beyond en and pt-BR
- Kubernetes and multi-region

## Privacy (LGPD and GDPR by design)

- Customers have **no account**. A ticket is an unguessable link.
- The only personal data is an **optional first name**, deleted 24 hours after the ticket closes.
- Push subscriptions are deleted when the ticket closes.
- Owners and staff have accounts (email and name), and can delete them.

## Where it can grow

The core stays simple: one location, unlimited tickets, push notifications. Bigger places would
need SMS and WhatsApp, several locations, history and reports, a custom-branded board, and an
API with webhooks. The data model is multi-tenant from day one, so none of this needs a rewrite.
None of it is built until someone asks.

## What success looks like

- One real place uses it for a month.
- A customer takes a ticket in under 10 seconds from the scan.
- Staff learn the console in under a minute, without help.
- The system keeps its guarantees under load: no ticket number issued twice and no ticket
  called twice. A load test shows the numbers for this, measured and published.
