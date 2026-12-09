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
│   ├── new/                   Create a queue: QR code, staff link, TV link
│   ├── join/[code]/           Take a ticket after scanning the QR code
│   ├── t/[token]/             The customer's live ticket ("your turn" screen)
│   ├── console/[code]/        Staff console: call next, recall, served, missed, walk-ins
│   ├── display/[code]/        Full-screen TV board
│   ├── signin/                Sign in with an email link or Google; verify/ opens the link
│   ├── account/               Who is signed in, sign out
│   ├── manifest.ts            Web app manifest (installable, maskable icons)
│   ├── globals.css            Tailwind layers and base styles
│   ├── motion.css             Every CSS animation, all behind prefers-reduced-motion
│   └── tokens.css             Generated from design/tokens.json (not committed)
├── components/                Header, SiteMenu (full-screen dialog), SectionNav, ThemeToggle,
│   │                          AccountLink, LanguageSwitch, Ticket, Mark, LineDots, ErrorNote
│   └── landing/               HeroTicket, LineStory, HowItWorks, Screens, LiveDemo, Spotlight,
│                              Magnetic, LandingScene and scene.ts (Three.js background)
├── lib/
│   ├── gsap.ts                Loads GSAP and ScrollTrigger on demand (landing only)
│   ├── theme-script.ts        Inline script that applies the saved theme before first paint
│   ├── theme.ts               useTheme and setThemePref (with a View Transition reveal)
│   ├── ui-events.ts           Menu open and close events the background scene listens to
│   ├── api.ts                 API client; commands send an Idempotency-Key, session calls a CSRF token
│   ├── api-schema.ts          Generated from contracts/openapi (not committed)
│   ├── useQueueStream.ts      SSE hook: snapshot first, then events applied by sequence
│   ├── useLatest.ts           Loads a snapshot and reloads it on demand
│   └── storage.ts             Staff keys and the customer's tickets in local storage
├── e2e/live-queue.spec.ts     Playwright: staff laptop, TV and two phones in one line, live
├── e2e/sign-in.spec.ts        Playwright: the link from the email signs in once, then sign out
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
| `/waitless/new` | Owner | No |
| `/waitless/join/{code}` | Customer, from the QR code | No |
| `/waitless/t/{token}` | Customer, while waiting | Yes, SSE |
| `/waitless/console/{code}#key=…` | Staff (the key sits in the URL fragment, which browsers never send to a server) | Yes, SSE |
| `/waitless/display/{code}` | Any TV with a browser | Yes, SSE |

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
