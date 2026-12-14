# Waitless: run it locally and test it on several devices

[Português (Brasil)](../pt-BR/LOCAL-DEV.md)

Everything runs on your machine with containers. No cloud account and no secret is needed for
local development.

## 1. Install the tools (once)

| Tool | macOS | Why |
|---|---|---|
| Container runtime | `brew install --cask orbstack` (or Docker Desktop, Colima) | PostgreSQL, Kafka and Schema Registry, Testcontainers |
| [mise](https://mise.jdx.dev) | `brew install mise` | Installs the exact JDK, Node, and Go versions from `.mise.toml` |
| JDK 25, Node 24, and Go 1.26 | `mise install` inside the repository | API and web (`route.go` handlers) |
| pnpm | `corepack enable` | Web package manager (version pinned in `apps/web/package.json`) |

Gradle comes with the repository (`./gradlew`), so you don't install it.

```bash
git clone https://github.com/GuilhermeEsdras/waitless.git
cd waitless
mise install
corepack enable
(cd apps/web && corepack prepare --activate)   # uses the pinned pnpm from any folder
```

## 2. Files you create by hand

For a plain local run: **none**. Every setting has a local default.

| File | When you need it | How |
|---|---|---|
| `apps/web/.env.local` | Only if the API is not on `http://localhost:8080` | Copy `apps/web/.env.example` |
| `.env` (repository root) | Only to run the API against the cloud services | Copy `.env.example`, fill in your own values |
| `.secrets/aiven-ca.pem` | Same as above | Aiven console > `waitless-kafka` > Overview > CA certificate > Download |

All three are gitignored. `apps/web/app/tokens.css` is generated from `design/tokens.json`
on every `dev` and `build`; don't edit it.

## 3. Start it

Three terminals, from the repository root:

```bash
# 1. PostgreSQL, Kafka, Schema Registry and Mailpit (add lgtm for Grafana)
docker compose -f infra/compose.yaml up -d postgres kafka schema-registry mailpit

# 2. API on http://localhost:8080 (first run downloads dependencies, about 2 minutes)
./gradlew :apps:api:bootRun

# 3. Web on http://localhost:3000/waitless
pnpm --dir apps/web install
pnpm --dir apps/web dev
```

Check the API: `curl http://localhost:8080/actuator/health` returns `{"status":"UP"}`.

The API creates a demo queue, **DEMO42**, served by a bot that calls a ticket every 40 seconds.
Open <http://localhost:3000/waitless/join/DEMO42> to try it right away.

## 4. Walk through it on one computer

1. Open <http://localhost:3000/waitless/new>, type a name and create a queue.
2. The page shows three things. Keep them:
   - the **QR code** and join link, for customers;
   - the **staff link** (`/console/CODE#key=...`). The key after `#` is the only staff password,
     and it never reaches the server logs. Anyone with this link can run the queue.
   - the **TV link** (`/display/CODE`).
3. Open the staff link in one window, the TV link in another and the join link in a private window.
4. Take a ticket, press **Call next** in the console and watch the ticket and the TV change.

To sign in, open <http://localhost:3000/waitless/signin> and ask for a link. Locally the email
lands in Mailpit at <http://localhost:8025>; open it and click the link. You land on
<http://localhost:3000/waitless/app>: type a business name and press **Open my place**. Queues
you made at `/new` on the same browser show up there, ready to add to the business. Invites sent from **Team** land in Mailpit too; open the link in
a private window to join as that person. The Google button
appears only when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set.

## 5. Test with two or more devices

### Option A: the live site (easiest, any network)

Use the deployed app at **<https://lab.esdras.tech/waitless>**. The API starts on
demand, so the first request after a quiet period can take about a minute.

| Device | Role | Open |
|---|---|---|
| Laptop | Staff desk 1 | Create a queue at `/new`, open the staff link |
| Second laptop, tablet or phone | Staff desk 2 | The same staff link (send it to yourself) |
| TV, monitor or a third browser | Board | `/display`, full screen (F11); type its code in the **TVs** tab of the console |
| Two or more phones | Customers | Scan the QR code on the laptop screen |

### Option B: your local network

Every device must be on the same Wi-Fi as your computer. Phones can't reach `localhost`, so
the web and the API use your computer's network address:

```bash
IP=$(ipconfig getifaddr en0)    # macOS; on Linux: hostname -I | cut -d' ' -f1
echo "$IP"

# Terminal 2: API that accepts the web origin on your network
WEB_ORIGINS="http://$IP:3000,http://localhost:3000" ./gradlew :apps:api:bootRun

# Terminal 3: web listening on every interface, calling the API by IP
NEXT_PUBLIC_API_URL="http://$IP:8080" WAITLESS_DEV_HOSTS="$IP" pnpm --dir apps/web dev -H 0.0.0.0
```

Then, **on the computer too**, open `http://<IP>:3000/waitless/new` and create the queue from
there: the QR code uses the address in the browser, so a queue created on `localhost` gives
phones a link they can't open. If macOS asks whether Java and Node may accept incoming
connections, allow them.

Plain `http` on a local address is not a secure context, so phones may block vibration and
keeping the screen on. Use option A to test those.

### What to check

| Scenario | Expected |
|---|---|
| Two phones take a ticket at the same moment | Different numbers, no gap |
| A phone retries (refresh, double tap, flaky network) | Same ticket, not a new one |
| **Call next** in the console | The phone shows "your turn", vibrates and chimes; the TV changes within about a second |
| Two staff devices press **Call next** together | Each calls a different ticket |
| Lock a phone for a minute, unlock it | The ticket page catches up on its own |
| Airplane mode on, then off | The page reconnects and shows the current state |
| A customer taps **Leave the line** | The console and the TV drop the ticket |
| Recall, served, no-show, pause, close in the console | Every screen reflects it |
| Switch the language (top right) | Every text changes between English and Portuguese |

## 6. Tests and checks

```bash
./gradlew :apps:api:spotlessApply         # format Java and Kotlin (spotlessCheck only checks)
./gradlew :apps:api:test                  # unit, ArchUnit, Modulith and Testcontainers tests
pnpm --dir apps/web format                # Prettier (format:check only checks)
pnpm --dir apps/web lint                  # Oxlint: bugs, React, accessibility, Next.js
pnpm --dir apps/web lint:contract         # Redocly on contracts/openapi
pnpm --dir apps/web lint:unused           # Knip: unused files, exports and dependencies
pnpm --dir apps/web check:messages        # every message key exists in en and pt-BR
pnpm --dir apps/web typecheck
pnpm --dir apps/web test                  # Vitest: unit tests and every story in both languages and themes
pnpm --dir apps/web design-system         # Storybook -> http://localhost:6006
pnpm --dir apps/web cover                 # new cover images, with design-system running
pnpm --dir apps/web build
pnpm --dir apps/web test:e2e              # Playwright: staff, TV and two phones, and sign-in, on the real stack
```

`pnpm install` also installs the git hooks ([`lefthook.yml`](../../lefthook.yml)): a commit formats and lints
the staged files and checks the message, a push runs the types, unit tests and unused-code check. Skip them
once with `LEFTHOOK=0`.

The API tests start their own PostgreSQL and Kafka containers, so the container runtime must be
running. The end-to-end test needs `scripts/up.sh` first; it reuses an API or web already running
on ports 8080 and 3000 and starts them itself otherwise. The first time, install the browser with
`pnpm --dir apps/web exec playwright install chromium`.

To follow one click through the system, start Grafana and run the API with its tracing agent:

```bash
docker compose -f infra/compose.yaml up -d lgtm
./gradlew :apps:api:bootRun -Ptracing     # then http://localhost:3001 > Explore > Tempo
```

Load tests are in [`load/`](../../load/README.md).

## 7. Stop and clean up

```bash
docker compose -f infra/compose.yaml down      # stop, keep the data
docker compose -f infra/compose.yaml down -v   # stop and wipe the local database
```

## 8. Free disk space

| Script | What it does | To come back |
|---|---|---|
| `scripts/sleep.sh` | Stops the local containers and the Gradle daemon. Deletes nothing. | Section 3 |
| `scripts/clean.sh` | Also deletes everything that can be rebuilt: build outputs, `node_modules`, `.next`, this project's Gradle and Next caches, the compose Docker volumes and images. Asks first. | `mise install`, then section 3 (the first run downloads everything again) |
| `scripts/clean.sh --deep` | On top of that, the global Gradle and pnpm caches and the Testcontainers Docker images. Affects other projects that use the same tools. | Same, slower |

Code, `.env` and `.secrets/` are never deleted.

## 9. When something fails

| Symptom | Fix |
|---|---|
| `Cannot find a Java installation ... languageVersion=25` | Run `mise install` in the repository, open a new terminal |
| `Port 5432/9092/8080 is already in use` | Another PostgreSQL, Kafka or app is running: stop it, or `docker ps` to find it |
| Browser console shows a CORS error | Add the web address to `WEB_ORIGINS` when starting the API |
| Web page loads but every action fails | The API is down or `NEXT_PUBLIC_API_URL` points to the wrong place |
| Phone can't open the page on option B | Same Wi-Fi? Firewall allowed? Used the IP, not `localhost`? |
| API logs `Connection to node -1 could not be established` | Kafka is not running: `docker compose -f infra/compose.yaml up -d kafka` |
