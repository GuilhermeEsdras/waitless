# Waitless brand

## Name

**Waitless** reads two ways, and both are the product:

- **wait less**: you stop standing in line. You keep your place and go live your life.
- **weightless**: waiting stops weighing on you. The brand feels light, calm and unhurried.

It is easy to say in English and in Portuguese ("ueit-less"), it is one word, and it fits on a
ticket, a QR poster and a TV board.

## Taglines

| Use | English | Português (Brasil) |
|---|---|---|
| Primary | **Leave the line. Keep your place.** | **Saia da fila. Sem perder a vez.** |
| Short | Wait less. | Espere menos. |
| For businesses | A virtual queue, set up in two minutes. | Fila virtual pronta em dois minutos. |
| "Your turn" moment | You're up. | Sua vez. |

## Who it is for

- **People who wait**: at the barbershop, the health clinic, the food bank, the food truck.
  Usually on a cheap Android phone, with a weak signal, in a hurry.
- **People who serve**: the barber, the receptionist, the volunteer. One hand busy, no time to
  learn software, often no computer at all.

Both audiences pick the aesthetic: high contrast, big type, nothing to learn.

## Voice

- **Plain and warm.** Say what happens: "We'll ping you when you're 3 away." Not "Real-time
  notifications powered by...".
- **Short.** A person in a line reads one line.
- **Calm.** Waiting is stressful, so the product never shouts. The only loud moment is "You're up."
- **Honest.** No fake numbers, no "trusted by thousands". When it's a demo, say so.
- **Writing rules:** sentence case, active voice, no em dashes, no "seamless", "elevate",
  "revolutionize" or "next-gen". The button says what happens ("Take a ticket"), and the result
  repeats it ("Ticket taken").

## Logo

### The mark

A **W drawn as a line of people**. The stroke walks down and up like a queue folding on
itself, and its last stroke stops short: the final person (the cobalt dot) has **left the line
and floats above it**. That is the whole promise in one shape: you leave the line and keep your
place.

```
 ●╲    ╱╲    ╱     ●  ← you: off the line, still in the queue
   ╲  ╱  ╲  ╱
    ╲╱    ╲╱
```

- Geometry: a single 11-unit round-capped stroke on a 96-unit grid, plus a 9-unit dot.
- The dot is the only place where the accent lives in the logo.

### Files (`docs/brand/assets`)

| File | Use |
|---|---|
| `mark.svg` | The mark on light backgrounds |
| `mark-dark.svg` | The mark on ink or photos |
| `lockup.svg` | Mark + wordmark, horizontal (outline the text before print) |
| `icon.svg` | App icon (iOS, Android, PWA), rounded tile |
| `icon-maskable.svg` | Android maskable icon (safe zone respected) |
| `favicon.svg` | Browser tab, works from 16 px |

### Wordmark

`waitless` in **Instrument Sans SemiBold**, lowercase, tracking -0.04em. Lowercase because the
brand is approachable, not institutional.

### Do and don't

- Keep clear space around the mark equal to the dot's diameter.
- Minimum size: 16 px for the favicon tile, 24 px for the bare mark.
- Never recolor the line in cobalt, never add a second accent, never add gradients, shadows or
  outlines, never rotate it.

## Color

One accent, cool neutrals. Waiting rooms are noisy; the interface is the quiet part.

| Name | Hex | Role |
|---|---|---|
| Ink | `#0e1525` | Text, dark surfaces, the mark's line |
| Graphite | `#4a5468` | Secondary text (7.2:1 on Snow) |
| Fog | `#e6e9ef` | Borders and quiet surfaces |
| Snow | `#f8f9fb` | Page background |
| **Cobalt** | `#2f4ae0` | **The one accent**: primary actions, links and the "your turn" state |
| Cobalt Lift | `#7b8fff` | Cobalt on dark surfaces (6.3:1 on Ink) |
| Danger | `#c8323c` | Errors and destructive actions only |
| Danger Lift | `#f2707a` | Danger on dark surfaces (5.9:1 on the dark surface) |

**Cobalt means "act now".** A ticket turns fully cobalt when it is called, the TV board flashes
cobalt behind the number being called, and the primary button is cobalt. If something is cobalt
and you don't need to act, it's a bug.

Tokens live in [`design/tokens.json`](../../design/tokens.json), the single source of truth.

## Type

| Role | Family | Why |
|---|---|---|
| Display | **Big Shoulders Display** 700-800 | Condensed signage digits, the language of "now serving" boards. Used for ticket numbers and very few headlines. |
| Text and UI | **Instrument Sans** 400-600 | Clear and friendly, with a bit of character. Also the wordmark. |
| Code | **Geist Mono** 400-500 | Queue codes ("BRB-7K2"), pairing codes, technical docs |

All three are free (SIL Open Font License) and self-hosted, so nothing loads from a third party.

## The signature: the ticket

Everything grows from one object, the **ticket**: a white card with two half-circle notches on the
sides, a perforated line, and a giant condensed number.

- **Waiting:** white ticket, number in Ink, "4 ahead of you" under the perforation.
- **Called:** the ticket floods cobalt, the number turns white, the phone vibrates and says
  "You're up". This is the only loud moment in the product.
- **Served:** the ticket fades to Fog and lifts away, weightless.

The same ticket appears on the phone, on the TV board (huge), on the printed QR poster and on the
landing page, where the hero is a **real, working ticket** you can take with your own phone.

## Iconography

[Phosphor Icons](https://phosphoricons.com), Regular weight, 1.5 px visual stroke, sized in steps
of 4 px. No hand-drawn icons, no emoji in the interface.

## Imagery

- Real places that queue: a barbershop chair, a clinic bench, a food bank table. Photos with
  permission, never stock people smiling at laptops.
- No fake product screenshots made of boxes. Show the real app or show nothing.

## Motion

- Ease: `cubic-bezier(0.23, 1, 0.32, 1)` for things arriving, `cubic-bezier(0.32, 0.72, 0, 1)`
  for things settling.
- Only `transform` and `opacity` animate.
- The queue moves like a queue: when someone ahead is served, the ticket count ticks down and
  the line slides one step. Nothing else loops.
- Under `prefers-reduced-motion`, all motion is off. The "your turn" color change stays, because
  it is information.

## Accessibility floor

- Text contrast at least 4.5:1, big numbers at least 3:1 (we exceed both).
- Every state change is announced through an `aria-live` region, not only by color.
- Touch targets of at least 44 px. The "I'm on my way" button is at least 56 px tall.
- Works without login, without installing anything, on a 5-year-old Android phone.
