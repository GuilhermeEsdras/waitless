<a id="top"></a>

<p align="center">
  <a href="../../README.md">
    <img src="../../docs/brand/assets/icon.svg" alt="Waitless" width="38">
  </a>
</p>

<h1 align="center">apps/web</h1>

<p align="center">
  <strong>Four real-world interfaces (landing, customer ticket, staff console, TV board) in one Serwist-powered Next.js PWA.</strong>
</p>

<p align="center">
  <img alt="Next.js 16.5" src="https://img.shields.io/badge/Next.js_16.5-000000?style=flat-square&logo=nextdotjs&logoColor=white">
  <img alt="Go 1.26" src="https://img.shields.io/badge/Go_1.26-00ADD8?style=flat-square&logo=go&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React_19-149ECA?style=flat-square&logo=react&logoColor=white">
  <img alt="TypeScript 5.9" src="https://img.shields.io/badge/TypeScript_5.9-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white">
  <img alt="Base UI" src="https://img.shields.io/badge/Base_UI_1.9-000000?style=flat-square">
  <img alt="Motion" src="https://img.shields.io/badge/Motion_15-FFF312?style=flat-square&logo=framer&logoColor=black">
  <img alt="next-intl" src="https://img.shields.io/badge/next--intl-4.16-2f4ae0?style=flat-square">
  <img alt="Serwist PWA" src="https://img.shields.io/badge/Serwist_PWA-5A0FC8?style=flat-square&logo=pwa&logoColor=white">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white">
  <img alt="GSAP" src="https://img.shields.io/badge/GSAP_3.15-88CE02?style=flat-square&logo=greensock&logoColor=white">
  <img alt="Playwright" src="https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white">
  <img alt="Vercel" src="https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white">
</p>

<p align="center">
  📍 <a href="../../README.md">Waitless</a> / <strong>apps/web</strong> · Step 2 of 8<br>
  <a href="../api/README.md">api</a> · <strong>web</strong> · <a href="../../contracts/README.md">contracts</a> · <a href="../../design/README.md">design</a> · <a href="../../build-logic/README.md">build-logic</a> · <a href="../../infra/README.md">infra</a> · <a href="../../scripts/README.md">scripts</a> · <a href="../../docs/README.md">docs</a>
</p>

---

## Table of Contents

- [Why this folder exists](#why-this-folder-exists)
- [Real screens in action](#real-screens-in-action)
- [Data flow and PWA resilience](#data-flow-and-pwa-resilience)
- [Code highlights from the real codebase](#code-highlights-from-the-real-codebase)
- [Screens and routes](#screens-and-routes)
- [Design system](#design-system)
- [Deep-dive references](#deep-dive-references)
- [Run and verify](#run-and-verify)

## Why this folder exists

Customers waiting at a clinic are holding a phone on shaky mobile data. Receptionists are tapping
through a line on a shared tablet. A lobby TV sits mounted across the room showing big condensed
numbers. Shipping three separate frontend repos for those surfaces would slow down every change.

`apps/web` puts every surface inside **one Next.js App Router codebase** served cleanly under the
`/waitless` basePath ([`next.config.ts`](next.config.ts)), while keeping strict boundaries:
- API requests and long-lived SSE streams go **directly from the browser to the API** (never through Vercel serverless functions, keeping costs at $0 and streams alive).
- All types are generated straight from `waitless-api.yaml` (`pnpm generate`), so breaking backend changes fail TypeScript before code ships.
- Staff screens share one set of accessible parts ([`components/molecules`](components/molecules)): Base UI for behavior, Motion for lists, Sonner for toasts, all styled by [`app/ui.css`](app/ui.css). Customer pages load none of it, so the ticket stays light.
- Every user-facing string lives in [`messages/en.json`](messages/en.json) and [`messages/pt-BR.json`](messages/pt-BR.json), with CI failing on missing keys.

## Real screens in action

<table>
  <tr>
    <td align="center" width="33%">
      <a href="app/t/%5Btoken%5D/page.tsx"><img src="../../docs/screenshots/en/ticket-called.png" alt="Customer your turn screen" width="220"></a><br>
      <sub><b>Customer Ticket</b>: blue alert, chime, vibration, Web Push</sub>
    </td>
    <td align="center" width="33%">
      <a href="app/console/%5Bcode%5D/page.tsx"><img src="../../docs/screenshots/en/console.png" alt="Staff console"></a><br>
      <sub><b>Staff Console</b>: desks, call next, recall, walk-ins, live viewers</sub>
    </td>
    <td align="center" width="33%">
      <a href="app/display/%5Bcode%5D/page.tsx"><img src="../../docs/screenshots/en/display.png" alt="TV display board"></a><br>
      <sub><b>TV Board</b>: now serving, next up, QR code to join</sub>
    </td>
  </tr>
</table>

## Data flow and PWA resilience

```mermaid
flowchart LR
  subgraph Surfaces["Browser Surfaces (/waitless)"]
    Phone["Customer Phone<br/>/join · /t/{token}"]
    Staff["Staff Console<br/>/app · /console/{code}"]
    TV["TV Display<br/>/display"]
  end

  SW["Serwist Service Worker<br/>(public/sw.js)"]
  API["Waitless API<br/>(Direct REST + SSE)"]
  BG["Background Sync<br/>waitless-leave-queue"]
  Offline["Offline Shell<br/>/waitless/offline"]

  Phone & Staff & TV <-->|REST + EventSource| API
  Phone -->|static & nav cache| SW
  SW -.->|offline DELETE /api/tickets| BG -.->|replayed on signal| API
  SW -.->|no network| Offline
  API -->|Web Push VAPID| SW -->|showNotification| Phone
```

## Code highlights from the real codebase

### 1. Live SSE stream with automatic snapshot resync

When a phone wakes from sleep or changes between Wi-Fi and 4G, [`useQueueStream.ts`](lib/useQueueStream.ts)
reopens `EventSource`, propagates `viewers` presence counts, and triggers a fresh snapshot on `visibilitychange`:

```ts
export function useQueueStream(
  queueId: string | undefined,
  onUpdate: (update: QueueUpdate | null) => void,
  options?: StreamOptions,
) {
  const [connected, setConnected] = useState(false);
  // ...refs keep callbacks fresh without reopening EventSource
  const role = options?.role ?? "viewer";

  useEffect(() => {
    if (!queueId) return;
    const query = role !== "viewer" ? `?role=${encodeURIComponent(role)}` : "";
    const source = new EventSource(`${API_URL}/api/streams/queues/${queueId}${query}`);
    source.onopen = () => {
      setConnected(true);
      callback.current(null);
    };
    source.onerror = () => setConnected(false);
    source.addEventListener("queue", (event) => callback.current(JSON.parse((event as MessageEvent).data)));
    source.addEventListener("viewers", (event) => {
      const data = JSON.parse((event as MessageEvent).data) as { viewers: number };
      viewersCallback.current?.(data.viewers);
    });
    const refresh = () => document.visibilityState === "visible" && callback.current(null);
    document.addEventListener("visibilitychange", refresh);
    return () => { source.close(); document.removeEventListener("visibilitychange", refresh); };
  }, [queueId, role]);

  return connected;
}
```

### 2. Offline-tolerant Service Worker with Serwist & Background Sync

Bundled by [`scripts/build-sw.mjs`](scripts/build-sw.mjs), [`worker/sw.ts`](worker/sw.ts) caches static
assets, gives queue snapshots a 3-second network timeout, queues offline "leave the line" actions, and
renders incoming Web Push alerts:

```ts
// Leaving a line while offline is queued with Background Sync and replayed when signal returns.
{
  matcher: ({ request, url }) => request.method === "DELETE" && LEAVE_TICKET_RE.test(url.pathname),
  method: "DELETE",
  handler: new NetworkOnly({
    plugins: [
      new BackgroundSyncPlugin("waitless-leave-queue", {
        maxRetentionTime: 60 * 12,
      }),
    ],
  }),
}
```

## Screens and routes

| Route (under `/waitless`) | Audience | Live updates | Source |
|---|---|---|---|
| `/` | Marketing landing (logged-out) or tailored Customer / Signed-In / Business hub | Yes (demo / tickets) | [`app/page.tsx`](app/page.tsx) |
| `/for` & `/for/{slug}` | SEO use-case guides (`barbershops`, `clinics`, `food-trucks`, `events`) | No | [`app/for/page.tsx`](app/for/page.tsx) |
| `/docs` | Public engineering overview | No | [`app/docs/page.tsx`](app/docs/page.tsx) |
| `/status` | Branded live status, cold-wake probe, keep-alive liveness latency, SVG badge previews | 30s (5s waking) | [`app/status/page.tsx`](app/status/page.tsx) |
| `/api/status`, `/api/badge/{code}` & `/api/cover` | Go 1.26 Route Handlers (`route.go`) probing backend health/demo, rendering flat-square badges, and serving the live dark/light SVG cover | Live (`Go`) | [`app/api/status/route.go`](app/api/status/route.go) |
| `/robots.txt` & `/sitemap.xml` | Dynamic crawler rules and canonical URL index under `/waitless` | No | [`app/sitemap.ts`](app/sitemap.ts) |
| `/app` | Owner/manager dashboard: onboarding, rename, locations, recent activity | No | [`app/app/page.tsx`](app/app/page.tsx) |
| `/app/team` | Team directory, roles, invites | No | [`app/app/team/page.tsx`](app/app/team/page.tsx) |
| `/admin` | Superadmin platform telemetry, demo control, full business/queue/account governance, audit | No | [`app/admin/page.tsx`](app/admin/page.tsx) |
| `/invite` | Accept email invite (`#token=...`) | No | [`app/invite/page.tsx`](app/invite/page.tsx) |
| `/new` | Zero-signup instant queue generator | No | [`app/new/page.tsx`](app/new/page.tsx) |
| `/join/{code}` | Customer QR check-in screen | No | [`app/join/%5Bcode%5D/page.tsx`](app/join/%5Bcode%5D/page.tsx) |
| `/t/{token}` | Customer live ticket, sound, vibration, wake lock, push toggle | SSE + Push | [`app/t/%5Btoken%5D/page.tsx`](app/t/%5Btoken%5D/page.tsx) |
| `/console/{code}` | Staff console (session or `#key=...` fragment), desk pills, walk-ins | SSE | [`app/console/%5Bcode%5D/page.tsx`](app/console/%5Bcode%5D/page.tsx) |
| `/poster/{code}` | Printable QR poster (A4 or Letter) | No | [`app/poster/%5Bcode%5D/page.tsx`](app/poster/%5Bcode%5D/page.tsx) |
| `/display` | TV pairing mode (6-char code -> paired queue board) | SSE | [`app/display/page.tsx`](app/display/page.tsx) |
| `/display/{code}` | Direct TV board link | SSE | [`app/display/%5Bcode%5D/page.tsx`](app/display/%5Bcode%5D/page.tsx) |
| `/signin` & `/signin/verify` | Magic-link & Google sign-in | No | [`app/signin/page.tsx`](app/signin/page.tsx) |
| `/account` | Signed-in account profile and sign-out | No | [`app/account/page.tsx`](app/account/page.tsx) |
| `/offline` & Error views | Offline PWA fallback + branded 404 / 500 views | No | [`app/offline/page.tsx`](app/offline/page.tsx) |

## Design system

<a href="https://lab.esdras.tech/waitless/design-system/index.html">
  <img src=".storybook/static/cover.en.png" alt="Waitless design system: five components standing in line, from a button to a whole screen." width="100%">
</a>

`components/` follows Atomic Design: `atoms`, `molecules`, `organisms`, `templates`, and the pages in `app/`. A level
uses itself and the levels below it. [`.oxlintrc.json`](.oxlintrc.json) turns that into a lint error, and
`components/runtime` holds what draws nothing (service worker, page visits, navigation progress).

| Piece | What it does |
|---|---|
| [`design-system/`](design-system) | The welcome page, the foundations (logo, color, type, space, motion, icons, voice) and the pages as stories |
| [`design-system/demo-api.ts`](design-system/demo-api.ts) | An example barbershop in memory, in the shapes of the OpenAPI contract. Stories never talk to the real API |
| [`design-system/messages`](design-system/messages) | The design system's own text, in both languages. `check:messages` covers it too |
| [`.storybook/`](.storybook) | The branded frame, and one theme and one language shared by the toolbar, the stories and the product's own controls |
| `pnpm cover` | Photographs the cover from the real components, in both languages |

To add a component: put it in its level's folder, write `Name.stories.tsx` beside it with the example text from
`useExample()`, and add its name and its "use for" and "avoid" lines to `design-system/messages`. A unit test fails when
one of them is missing.

## Deep-dive references

<details>
<summary>📂 Complete frontend folder structure</summary>

```text
apps/web
├── app/                       App Router pages (incl. /status, /for, /for/[slug], robots.ts, sitemap.ts),
│                              Go Route Handlers (api/status/route.go, api/badge/[code]/route.go, api/cover/route.go),
│                              globals.css, motion.css, ui.css, manifest.ts, not-found.tsx, error.tsx
├── internal/waitlessapi/      Go 1.26 shared HTTP health/board prober and SVG badge generator
├── components/                Atomic Design: each level uses only itself and the levels above it in this list
│   ├── atoms/                 Button, IconButton, Input, Badge, Mark, Spinner, LineDots, PeopleDots, Initials,
│   │                          Skeleton, Tooltip, ThemeToggle, LanguageSwitch, icons
│   ├── molecules/             Ticket, QueueTicket, Field, Select, Combobox, Tabs, Menu, Modal, Sheet, Confirm,
│   │                          AnimatedList, DeskPicker, LeaveDialog (native <dialog>), PushToggle, ServiceRow, WakeBanner
│   ├── organisms/
│   │   ├── site/              Header, SiteMenu, SectionNav, ActiveTicketDock, StatusView
│   │   ├── console/           Stage (now serving + call next), WaitingList, RecentList, Screens (TVs), Board
│   │   ├── places/            Onboarding, QueueItem, QueueSettings, DeskEditor, LocationSettings, StatBand,
│   │   │                      WeekChart, RecentActivity
│   │   ├── admin/             DemoControlCard and the admin tabs
│   │   └── landing/           HeroTicket, LineStory, HowItWorks, DeviceTrio, LiveDemo, ForBusiness, FeatureList,
│   │                          LandingScene & scene.ts
│   ├── templates/             PageShell, StaffShell (what the staff layouts share), page skeletons, home/
│   └── runtime/               ServiceWorker, PageVisitTracker, NavigationProgress: they draw nothing
├── design-system/             Welcome page, foundations, example data and the pages as stories
├── .storybook/                Branded Storybook frame, cover images and the theme and language switches
├── worker/
│   ├── sw.ts                  Serwist service worker source (precache, Background Sync, Web Push)
│   └── tsconfig.json
├── lib/
│   ├── api.ts                 Typed fetch client with Idempotency-Key & X-CSRF-TOKEN
│   ├── api-schema.ts          Generated by openapi-typescript (gitignored)
│   ├── useQueueStream.ts      SSE client hook
│   ├── useLatest.ts           Snapshot fetcher
│   ├── useSession.ts          Shared session state hook for menus and home hubs
│   ├── useActiveTickets.ts    Live revalidating store of active customer tickets
│   ├── seo.ts & useCases.ts   Canonical URLs, JSON-LD schemas, and venue use-case registry
│   ├── gsap.ts                Lazy-loaded GSAP + ScrollTrigger (landing only)
│   ├── theme.ts & theme-script.ts Dark/light theme state + zero-flash boot script
│   └── storage.ts             Staff keys, saved tickets, active org selection
├── messages/                  en.json (source) and pt-BR.json (parity enforced in CI)
├── public/                    Icons, maskable icons, Open Graph PNGs, built sw.js
├── scripts/
│   ├── tokens.mjs             design/tokens.json -> app/tokens.css
│   ├── build-sw.mjs           esbuild bundle for worker/sw.ts -> public/sw.js
│   ├── check-messages.mjs     Verifies en.json and pt-BR.json key parity, design system included
│   └── cover.mjs              Photographs the design system cover
└── e2e/                       Multi-device Playwright suite + Mailpit helper
```

</details>

<details>
<summary>🎭 Playwright multi-device E2E suite (apps/web/e2e)</summary>

| Spec | What it drives | Source |
|---|---|---|
| Live Queue | Staff laptop, TV display, two phones, two desks on one line, and active-ticket resume from `/` | [`live-queue.spec.ts`](e2e/live-queue.spec.ts) |
| Sign-In | Magic-link email read via Mailpit API, single-use check, sign-out | [`sign-in.spec.ts`](e2e/sign-in.spec.ts) |
| Places & Home Hub | Organization onboarding, location creation, queue claiming, tailored home hubs | [`places.spec.ts`](e2e/places.spec.ts) |
| Admin Governance | Role guard, `DEMO42` controls, business/location/queue/team governance, audit trail | [`admin.spec.ts`](e2e/admin.spec.ts) |
| SEO & Use Cases | `robots.txt`, `sitemap.xml`, JSON-LD schemas, `/for` guides, `noindex` headers | [`seo.spec.ts`](e2e/seo.spec.ts) |
| Status & Go Routes | Go `route.go` JSON probe, dynamic SVG status/queue badges, `/status` page | [`status.spec.ts`](e2e/status.spec.ts) |
| Team | Role-based invites, acceptance flow, role updates, member removal | [`team.spec.ts`](e2e/team.spec.ts) |
| Display Pairing | TV pairing code issuance, console binding, live update, unpairing reset | [`display-pairing.spec.ts`](e2e/display-pairing.spec.ts) |
| Poster | Printable QR poster rendering across A4 and Letter layouts | [`poster.spec.ts`](e2e/poster.spec.ts) |

</details>

<details>
<summary>⚙️ Environment variables and build generation</summary>

| Variable | Purpose | Source |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Direct API origin (e.g. `http://localhost:8080` or `https://waitless-api.esdras.tech`) | [`.env.example`](.env.example) |
| `WAITLESS_DEV_HOSTS` | Comma-separated LAN IPs for testing real phones over local Wi-Fi | [`next.config.ts`](next.config.ts) |

Running `pnpm generate` executes three steps cleanly in order:
1. `node scripts/tokens.mjs` -> generates `app/tokens.css` from `design/tokens.json`
2. `openapi-typescript` -> generates `lib/api-schema.ts` from `contracts/openapi/waitless-api.yaml`
3. `node scripts/build-sw.mjs` -> bundles `worker/sw.ts` into `public/sw.js` with `esbuild`

</details>

## Run and verify

```bash
pnpm --dir apps/web install
pnpm --dir apps/web dev             # http://localhost:3000/waitless
cd apps/web && go test ./internal/... && go vet ./internal/... ./app/api/status ./app/api/cover && go vet "./app/api/badge/[code]/route.go"
pnpm --dir apps/web check:messages  # Verify EN and PT-BR translation keys match
pnpm --dir apps/web lint            # Oxlint (also: format, lint:contract, lint:unused)
pnpm --dir apps/web test            # Vitest: unit tests and stories in Chromium, both languages and themes
pnpm --dir apps/web design-system   # Storybook on http://localhost:6006
pnpm --dir apps/web cover           # New cover images (with design-system running)
pnpm --dir apps/web typecheck       # Regenerates tokens/schema/sw + runs tsc
pnpm --dir apps/web build           # Production Next.js build
pnpm --dir apps/web test:e2e        # Multi-device Playwright tests (run scripts/up.sh first)
```

> [!TIP]
> Testing with real phones on the same Wi-Fi? Follow the step-by-step LAN checklist in
> [`docs/en/LOCAL-DEV.md`](../../docs/en/LOCAL-DEV.md#5-test-with-two-or-more-devices).

---

<table width="100%">
  <tr>
    <td align="left" width="33%"><a href="../api/README.md">← Previous: apps/api</a></td>
    <td align="center" width="34%"><a href="../../README.md">⌂ Repository Home</a> · <a href="#top">↑ Back to top</a></td>
    <td align="right" width="33%"><a href="../../contracts/README.md">Next: contracts →</a></td>
  </tr>
</table>
