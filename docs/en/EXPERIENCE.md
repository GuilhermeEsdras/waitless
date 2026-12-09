# Waitless: experience, motion and performance

The bar is award level (Awwwards scores design, usability, creativity and content, and its
Developer Award checks performance, semantics, accessibility and responsiveness). For Waitless
that means one thing: **every surface feels instant on a cheap phone, and a few rare moments
feel wonderful.**

## Where delight goes, and where it doesn't

Following Emil Kowalski's rule: the more often something happens, the less it animates.

| Moment | How often | Motion |
|---|---|---|
| Staff presses "call next" | Hundreds of times a day | **None** beyond a 120 ms press scale. Speed is the feature. |
| "3 ahead" becomes "2 ahead" | A few times per ticket | Digits roll (NumberFlow), 300 ms ease-out |
| Someone ahead is served | A few times per ticket | The dot row slides one step toward you and the served dot fades out (Web Animations API, 520 ms) |
| **"You're up"** | **Once per ticket** | **The signature:** cobalt floods out from the number (clip-path circle, 500 ms), phone vibrates, a short chime. The one loud moment. |
| Ticket is served | Once per ticket | A "Served" stamp lands on the ticket |
| TV board calls a number | Every few minutes, seen from far away | Vertical roll of the number, 400 ms ease-out, cobalt ring pulse behind it |
| Staff console list changes | Many times a day | Rows fade in with `@starting-style`, nothing else |
| Landing hero loads | Once per visit | The headline rises word by word, then the demo ticket "prints" (clip-path reveal) and plays a loop: 3, 2, 1 ahead, called, served. It tilts toward the pointer on desktop |
| Landing scroll story | Once per visit | Six dots in a line fold into the W of the mark and the last one lifts off as the cobalt dot (GSAP ScrollTrigger on an SVG, pinned and scrubbed) |
| Landing "How it works" | Once per visit | Pinned on desktop: the poster is scanned, the phone prints a ticket and turns cobalt, the TV rolls to the next number, in step with the three steps |
| Landing live board | Once per visit | The real demo line, connected only when the section is near the viewport |

Ambient touches (aurora, pointer spotlight, the marquee of places, the "live" ping) run only on
the landing and app headers, are pure CSS and pause or disappear under reduced motion.

Everything is off under `prefers-reduced-motion`, except the "you're up" color change, which
carries information.

## Motion stack (lightest tool that does the job)

| Need | Tool | Loaded where |
|---|---|---|
| Hover, press, enter states, staggers, reveals, color changes | CSS keyframes and transitions, `@starting-style`, scroll-driven animations (`animation-timeline: view()` behind `@supports`) | Everywhere, zero JavaScript. All of it lives in `app/motion.css` |
| The line moving one step | Web Animations API on the dot row | Ticket page, join page |
| Changing numbers | NumberFlow | Ticket page, staff console, landing live board |
| Scroll story, pinned "How it works" | GSAP + ScrollTrigger (`lib/gsap.ts`) | **Landing only**, dynamically imported after first paint. Sections render server side in their final state, so nothing is hidden if the script never loads |
| Toasts | Sonner | Staff console |
| Accessible primitives (dialogs, menus, drawers) | Base UI | Staff console, settings |

Rules (from the `emil-design-eng`, `animation-performance` and `gsap-performance` skills):

- Animate `transform`, `opacity` and `clip-path` only. Never `transition: all`.
- Easing comes from the tokens: `--ease-out` to enter, `--ease-in-out` to move on screen,
  linear only for constant motion (the marquee).
- Entrance animations use fill mode `backwards`, so hover and press transforms still work
  after they end.
- Hover effects only under `(hover: hover) and (pointer: fine)`.
- UI motion stays under 300 ms; enter with ease-out `cubic-bezier(0.23, 1, 0.32, 1)`, never ease-in.
- Never animate from `scale(0)`; start at 0.96 with opacity.
- Per-frame values go to `ref.current.style` or a GSAP tween, never React state.
- `tabular-nums` on every number that changes.

## Performance budget

Measured on a mid-range Android over 4G (Lighthouse "Moto G Power" profile), checked in CI.

| Page | JS (gzip, first load) | LCP | INP | CLS |
|---|---|---|---|---|
| Landing | ≤ 90 KB (GSAP loads later, on idle) | < 2.0 s | < 200 ms | < 0.05 |
| Ticket `/t/{token}` | ≤ 60 KB | < 1.5 s | < 100 ms | 0 |
| Join `/join/{code}` | ≤ 50 KB | < 1.5 s | < 100 ms | 0 |
| Staff console | ≤ 120 KB | < 2.0 s | < 100 ms | < 0.05 |
| TV board | ≤ 80 KB | < 2.5 s | n/a | 0 |

How:

- Landing and use-case pages are static (prerendered at build). No server work per visit.
- React Server Components by default; client islands only where there is interaction.
- Fonts self-hosted as WOFF2. Big Shoulders Display subset to `0-9 A-Z` and preloaded; the
  others use `font-display: swap` with metric-matched fallbacks (no layout shift).
- Images: AVIF/WebP at build time, explicit sizes, lazy below the fold.
- No analytics script on customer pages. Vercel Speed Insights only on the landing, if at all.

## PWA and caching

Built with Serwist (the maintained successor of next-pwa), which has a Turbopack integration.

| What | Strategy | Why |
|---|---|---|
| App shell, fonts, icons, CSS, JS | Precache, versioned per build | Ticket opens instantly on a second visit, even offline |
| Pages (`/t/…`, `/app`, `/display`) | Network first, 3 s timeout, fall back to cache | Fresh when online, still opens on a weak signal |
| Board snapshot `GET /api/queues/{code}/board` | Network first, short cache | Shows the last known state immediately, then the SSE stream catches up |
| Static assets with hashed names | Cache first, immutable | Never downloaded twice |
| `POST` commands | Never cached; "leave the line" retried with Background Sync and the same idempotency key | Safe retries on flaky networks |
| Push | Service worker shows the notification; tapping it opens the ticket | Works with the browser closed (Android, installed iOS PWA) |

Extras: Screen Wake Lock on the ticket page while waiting, Vibration API on "you're up",
manifest with maskable icons and theme color from the tokens, an offline page that shows the
last known ticket with an "offline" badge.

## Accessibility (part of the bar, not an extra)

- WCAG 2.2 AA: contrast, focus visible, targets ≥ 44 px, `aria-live` for queue changes.
- The TV board is readable at 6 m: numbers at least 20 % of the screen height.
- Works with VoiceOver and TalkBack end to end (tested by hand before each release).

## Craft checklist before shipping a surface

Run the skills in this order: `break-ui` (worst-case data), `fix-layout-shift`,
`review-animations`, `impeccable` audit, `web-design-guidelines`, then Lighthouse on the
budget above. Screenshots at 390, 768 and 1440 px, light and dark.
