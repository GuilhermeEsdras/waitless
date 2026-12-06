# Waitless: setup

Everything needed to build, run and deploy Waitless, in order, at zero cost and with no credit
card. Checked on 2026-12-06. Limits and trade-offs are in [COSTS.md](COSTS.md).

**Secrets never go into the repository, a chat or a doc.** They live in the Render and Vercel
environment settings, and in a gitignored `.env` on the laptop for development. The repository
holds only `.env.example` with fake values.

## Names

| Thing | Name |
|---|---|
| GitHub repository | `GuilhermeEsdras/waitless` (public) |
| Aiven project / services | `waitless` / `waitless-kafka`, `waitless-pg-db` (both DigitalOcean `sfo`, California) |
| Render web service | `waitless-api` (region Oregon, US West: closest to the Aiven services), `https://waitless-api-m6t2.onrender.com` |
| Vercel project | `waitless-web` (root `apps/web`), `https://waitless-esdras.vercel.app/waitless` |
| Resend domain / API key | `mail.esdras.tech` / `waitless-render` |
| Google Cloud project / OAuth client | `waitless-esdras` / `waitless-login` |
| cron-job.org job | `waitless-keepalive` |
| Kafka topics | `waitless.queue.events.v1`, `waitless.queue.stats.v1` (2 partitions each) |
| Java/Kotlin package | `tech.esdras.waitless` |
| Hostnames | `waitless-api.esdras.tech` (API), `mail.esdras.tech` (email), `lab.esdras.tech/waitless` (web) |

## 1. Local tools (development only)

| Tool | Install | Why |
|---|---|---|
| Container runtime | `brew install --cask orbstack` ([OrbStack](https://orbstack.dev)) | Kafka and PostgreSQL for local runs, Testcontainers |
| JDK 25 (LTS) | `mise use -g java@temurin-25` ([mise](https://mise.jdx.dev)) | The API. Gradle comes with the project's wrapper. |
| Node 24 + pnpm | `mise use node@24`, `corepack enable` | `apps/web` |
| k6 | `brew install k6` | Load tests |

Git in this repository uses the owner's personal email (set per repository, not globally).

## 2. Accounts, in order

| # | Service | When | What to do | Values produced |
|---|---|---|---|---|
| 1 | GitHub | Phase 0 | Unblock Actions at [settings/billing](https://github.com/settings/billing); create the public repo with no README, license or .gitignore | none |
| 2 | [Aiven](https://console.aiven.io/signup) | Phase 2 | Free Kafka with Karapace and the two topics; Free PostgreSQL in the same region | bootstrap URL, Kafka user and password, `ca.pem`, Schema Registry URL, JDBC URL |
| 3 | [Render](https://dashboard.render.com/register) | Phase 2 | Sign in with GitHub, access to this repo only; Web Service, Docker, build context `.` (repository root), Dockerfile `apps/api/Dockerfile`, Free, Oregon, health check `/actuator/health`; custom domain | none (secrets go in, nothing comes out) |
| 4 | Hostinger | Phase 2 | Add `CNAME waitless-api → <render target>`; touch nothing else (Google Workspace mail and Vercel records live there) | none |
| 5 | [cron-job.org](https://console.cron-job.org/signup) | Phase 2 | `GET https://waitless-api.esdras.tech/actuator/health` every 10 minutes, email on failure | none |
| 6 | [Resend](https://resend.com/signup) | Phase 3 | Domain `mail.esdras.tech` in São Paulo; DNS records at Hostinger; sending-only API key | `RESEND_API_KEY` |
| 7 | [Google Cloud](https://console.cloud.google.com) | Phase 3 | Google Auth Platform, External, Web client; redirect URIs `http://localhost:8080/login/oauth2/code/google` and `https://waitless-api.esdras.tech/login/oauth2/code/google` | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| 8 | Web Push (no account) | Phase 4 | `npx web-push generate-vapid-keys` | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` |
| 9 | Vercel (Hobby) | Phase 5 | Import the repo as `waitless-web`, root `apps/web`; rewrite `/waitless/:path*` from the Lab project | none |

Generated locally: `TOKEN_PEPPER` (`openssl rand -hex 32`).

## 3. Render environment

| Variable | From |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `prod` |
| `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` | Aiven PostgreSQL (`jdbc:postgresql://HOST:PORT/defaultdb?sslmode=require`) |
| `KAFKA_BOOTSTRAP_SERVERS`, `KAFKA_USERNAME`, `KAFKA_PASSWORD`, `KAFKA_CA_PEM` | Aiven Kafka (SASL_SSL, CA as PEM) |
| `SCHEMA_REGISTRY_URL`, `SCHEMA_REGISTRY_USER_INFO` | Aiven Karapace |
| `JAVA_TOOL_OPTIONS` | Set in the Dockerfile: `-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Xss512k` |
| `WEB_ORIGINS` | Comma-separated browser origins allowed by CORS, e.g. `https://lab.esdras.tech,https://waitless-web.vercel.app` |
| `TOKEN_PEPPER` | `openssl rand -hex 32`; never change it after launch, or ticket retries stop matching |
| `RESEND_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Phase 3 (already set, unused until sign-in ships) |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Phase 4 |

Vercel: `NEXT_PUBLIC_API_URL` (`https://waitless-api-m6t2.onrender.com` until the custom domain works, then
`https://waitless-api.esdras.tech`), `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (Phase 4).

How to create, rotate and place every secret and DNS record: [SECRETS.md](SECRETS.md).

## 4. Local run

Full guide, including tests on several devices: [LOCAL-DEV.md](LOCAL-DEV.md).

```bash
docker compose -f infra/compose.yaml up -d   # Kafka (KRaft), Schema Registry, PostgreSQL, Mailpit, Grafana LGTM
./gradlew :apps:api:bootRun                  # http://localhost:8080, creates the demo queue DEMO42
pnpm --dir apps/web dev                      # http://localhost:3000/waitless
```

`.mise.toml` pins JDK 25 and Node 24 for this folder. Mailpit catches every email at
`http://localhost:8025`. Grafana is at `http://localhost:3001`.

To check cloud credentials before a deploy, copy `.env.example` to `.env`, put the Aiven CA in
`.secrets/aiven-ca.pem` (both gitignored) and run `scripts/api-against-cloud.sh`.

## 5. Deploy

Render builds `apps/api/Dockerfile` from the repository root (layered jar on `eclipse-temurin:25-jre`,
non-root user) on every push to `main`. Check:

```bash
curl https://waitless-api.esdras.tech/actuator/health
```

## 6. Claude connectors (optional)

Render ([connector](https://claude.com/connectors/render), [MCP docs](https://render.com/docs/mcp-server))
for logs, deploys and metrics; Resend ([connector](https://claude.com/connectors/resend)) to check
the domain and send test emails. Already connected: Notion, Vercel, Neon, Supabase; GitHub
through `gh`.
