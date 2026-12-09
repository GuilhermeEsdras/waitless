# apps/web

The Next.js 16 app (React 19, TypeScript, Tailwind CSS 4) behind every screen: landing, join,
ticket, staff console and TV board. It is served under the `/waitless` base path, so it can live
at `lab.esdras.tech/waitless` behind a rewrite. API calls and Server-Sent Events go straight to
the API, never through serverless functions.

```text
apps/web
├── app/                       App Router, one folder per screen
│   ├── layout.tsx             Fonts, theme, metadata, Open Graph and app icons
│   ├── page.tsx               Landing page
│   ├── docs/                  Engineering overview and links to the source
│   ├── app/                   The owner's places: onboarding, queues per location, claiming;
│   │                          team/ lists members, roles and invites
│   ├── invite/                Join a team from an email invite
│   ├── new/                   Create a queue without an account: QR code, staff link, TV link
│   ├── join/[code]/           Take a ticket after scanning the QR code
│   ├── t/[token]/             The customer's live ticket ("your turn" screen)
│   ├── console/[code]/        Staff console: call next, recall, served, missed, walk-ins, TVs
│   ├── poster/[code]/         Printable QR poster in the queue's language, A4 or Letter
│   ├── display/               TV pairing: shows a code, then the paired queue's board
│   ├── display/[code]/        Full-screen TV board by the queue's link
│   ├── signin/                Sign in with an email link or Google; verify/ opens the link
│   ├── account/               Who is signed in, sign out
│   ├── manifest.ts            Web app manifest (installable, maskable icons)
│   ├── globals.css            Tailwind layers and base styles
│   ├── motion.css             Every CSS animation, all behind prefers-reduced-motion
│   └── tokens.css             Generated from design/tokens.json (not committed)
├── components/                Header, SiteMenu (full-screen dialog), SectionNav, ThemeToggle,
│   │                          AccountLink, LanguageSwitch, Ticket, Mark, LineDots, ErrorNote
│   ├── places/                Onboarding, QueueItem, AddForm (the /app dashboard)
│   ├── console/               Screens (pair and unpair TVs)
│   ├── display/               Board (the TV board, shared by both display routes)
│   └── landing/               HeroTicket, LineStory, HowItWorks, Screens, LiveDemo, Spotlight,
│                              Magnetic, LandingScene and scene.ts (Three.js hero line)
├── lib/
│   ├── gsap.ts                Loads GSAP and ScrollTrigger on demand (landing only)
│   ├── theme-script.ts        Inline script that applies the saved theme before first paint
│   ├── theme.ts               useTheme and setThemePref (with a View Transition reveal)
│   ├── api.ts                 API client; commands send an Idempotency-Key, session calls a CSRF token;
│   │                          staff calls use a staff key or the session (StaffAuth)
│   ├── api-schema.ts          Generated from contracts/openapi (not committed)
│   ├── useQueueStream.ts      SSE hook: snapshot first, then events applied by sequence
│   ├── useLatest.ts           Loads a snapshot and reloads it on demand
│   └── storage.ts             Staff keys, the customer's tickets and the chosen organization
├── e2e/live-queue.spec.ts     Playwright: staff laptop, TV and two phones in one line, live
├── e2e/sign-in.spec.ts        Playwright: the link from the email signs in once, then sign out
├── e2e/places.spec.ts         Playwright: set up a place and run its queue; claim a queue from /new
├── e2e/mail.ts                Reads links from Mailpit, signs in
├── i18n/request.ts            Picks en or pt-BR from the saved choice or the browser
├── messages/                  en.json (source) and pt-BR.json, the only place for UI copy
├── public/                    Icons, maskable icons, Open Graph images
│   └── screens/               Real captures for the landing, per language and theme (AVIF, WebP)
├── scripts/
│   ├── tokens.mjs             design/tokens.json → app/tokens.css (runs before dev and build)
│   ├── check-messages.mjs     Fails when en and pt-BR do not have the same keys
│   └── capture-screens.mjs    Seeds a line and captures phone, console and TV for public/screens
├── next.config.ts             basePath /waitless, dev origins for testing on other devices
├── playwright.config.ts       Starts the API and a production build, reuses them if running
└── .env.example               NEXT_PUBLIC_API_URL, WAITLESS_DEV_HOSTS
```

## Screens

| Route | Who uses it | Live updates |
|---|---|---|
| `/waitless` | Anyone | No |
| `/waitless/docs` | Anyone | No |
| `/waitless/app` | Owner, manager, staff (signed in) | No |
| `/waitless/app/team` | Everyone on the team; owners and managers invite | No |
| `/waitless/invite` | Someone invited by email (`#token=…`) | No |
| `/waitless/new` | Anyone trying it without an account | No |
| `/waitless/join/{code}` | Customer, from the QR code | No |
| `/waitless/t/{token}` | Customer, while waiting | Yes, SSE |
| `/waitless/console/{code}` | Staff, signed in; or with a staff link `#key=…` (the key sits in the URL fragment, which browsers never send to a server) | Yes, SSE |
| `/waitless/poster/{code}` | Owner or staff printing the queue's QR poster (A4 or Letter) | No |
| `/waitless/display` | A TV paired with the code it shows; staff type it in the console | Yes, SSE |
| `/waitless/display/{code}` | Any TV with a browser, by the queue's link | Yes, SSE |

## Run

```bash
pnpm install
pnpm dev                 # http://localhost:3000/waitless, API on http://localhost:8080
pnpm generate            # app/tokens.css and lib/api-schema.ts (runs before dev, build, typecheck)
pnpm typecheck
pnpm check:messages
pnpm build && pnpm start # production build, as deployed
pnpm test:e2e            # Playwright, four devices at once (needs scripts/up.sh)
pnpm capture:screens     # refresh public/screens from the running app (dev server and API up)
```

Testing with phones on the same Wi-Fi: [LOCAL-DEV](../../docs/en/LOCAL-DEV.md#5-test-with-two-or-more-devices).
