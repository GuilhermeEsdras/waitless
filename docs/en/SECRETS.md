# Waitless: secrets, DNS records and where each one goes

[Português (Brasil)](../pt-BR/SECRETS.md)

**Rule:** a secret lives in exactly two places: the service that runs it (Render or Vercel) and
the gitignored `.env` on the owner's laptop. Never in Git, a chat, Notion, an issue or a
screenshot. `.env.example` holds fake values only.

## Where each value goes

| Variable | Secret? | Created at | Local `.env` | Render (`waitless-api`) | Vercel (`waitless-web`) |
|---|---|---|---|---|---|
| `SPRING_DATASOURCE_URL` | yes | Aiven, `waitless-pg-db` | yes | yes | |
| `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` | yes | Aiven, `waitless-pg-db` | yes | yes | |
| `KAFKA_BOOTSTRAP_SERVERS` | no | Aiven, `waitless-kafka` | yes | yes | |
| `KAFKA_USERNAME`, `KAFKA_PASSWORD` | yes | Aiven, `waitless-kafka` | yes | yes | |
| `KAFKA_CA_PEM` | no (public certificate) | Aiven, `waitless-kafka` | file `.secrets/aiven-ca.pem` | yes, whole PEM text | |
| `SCHEMA_REGISTRY_URL` | no | Aiven, `waitless-kafka` (Schema Registry tab) | yes | yes | |
| `SCHEMA_REGISTRY_USER_INFO` | yes | `KAFKA_USERNAME:KAFKA_PASSWORD` | yes | yes | |
| `TOKEN_PEPPER` | yes | `openssl rand -hex 32` | yes | yes | |
| `WEB_ORIGINS` | no | the web addresses | optional | yes | |
| `SPRING_PROFILES_ACTIVE` | no | always `prod` on Render | | yes | |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | secret: yes | Google Cloud, `waitless-esdras` | yes | yes (used from Phase 3) | |
| `RESEND_API_KEY` | yes | Resend | yes | yes (used from Phase 3) | |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | private: yes | `npx web-push generate-vapid-keys` | yes | yes (Phase 4) | public key only (Phase 4) |
| `NEXT_PUBLIC_API_URL` | no | the API address | `apps/web/.env.local` | | yes |

## Send the secrets to Render without retyping them

1. Fill in `.env` from `.env.example`.
2. Run `scripts/render-env.sh`. It writes `.secrets/render.env` (gitignored) with the secret
   variables and prints only their names.
3. Render > `waitless-api` > **Environment** > **Add from .env** > paste the file content >
   **Save, rebuild and deploy**.

The public values (`SPRING_PROFILES_ACTIVE`, `KAFKA_BOOTSTRAP_SERVERS`, `SCHEMA_REGISTRY_URL`,
`KAFKA_CA_PEM`, `WEB_ORIGINS`) are already set on the service.

## Create or rotate each secret

Rotate a secret right away if it ever appears in a chat, a document or a commit.

### Aiven PostgreSQL password

1. <https://console.aiven.io> > project `waitless` > `waitless-pg-db` > **Users**.
2. Next to `avnadmin`, **Reset password** (or the three dots menu > Reset). Copy the new one.
3. Update `SPRING_DATASOURCE_PASSWORD` in `.env` and in Render. The URL and the user don't change.

### Aiven Kafka and Schema Registry password

1. `waitless-kafka` > **Users** > `avnadmin` > **Reset password**.
2. Update `KAFKA_PASSWORD` and `SCHEMA_REGISTRY_USER_INFO` (`avnadmin:<new password>`) in `.env`
   and in Render. Schema Registry (Karapace) uses the same user.
3. The CA certificate doesn't change.

### Google OAuth client secret

1. <https://console.cloud.google.com> > project `waitless-esdras` > **Google Auth Platform** >
   **Clients** > `waitless-login`.
2. **Add secret**, copy it, then **delete** the old secret (or disable it first and delete later).
3. Update `GOOGLE_CLIENT_SECRET` in `.env` and in Render.
4. Never download the client JSON into a shared place. If you did, delete that copy.

Redirect URIs already registered: `http://localhost:8080/login/oauth2/code/google` and
`https://waitless-api.esdras.tech/login/oauth2/code/google`.

### Token pepper

`openssl rand -hex 32`. Generate it once. Changing it after launch makes ticket retries stop
matching their first request, so rotate it only if it leaks.

### Resend API key (after the domain is verified)

1. <https://resend.com/api-keys> > **Create API key**.
2. Name `waitless-render`, permission **Sending access**, domain `mail.esdras.tech`.
3. The key is shown once. Put it straight into Render and `.env` as `RESEND_API_KEY`.

## DNS records at Hostinger

hPanel > **Domains** > `esdras.tech` > **DNS / Nameservers** > **DNS records**. For each record
choose the type, type the **Name** without `.esdras.tech`, fill **Points to** or **Content**,
leave TTL at the default and click **Add record**.

**Touch nothing that already exists.** The Google Workspace mail records and the Vercel records
for the other sites live there.

### API domain (`waitless-api.esdras.tech`)

1. Render > `waitless-api` > **Settings** > **Custom Domains** > **Add custom domain** >
   `waitless-api.esdras.tech`. Render shows the target.
2. At Hostinger: type `CNAME`, name `waitless-api`, points to `waitless-api-m6t2.onrender.com`.
3. Back on Render, click **Verify**. The TLS certificate is issued in a few minutes.
4. Then set Vercel `NEXT_PUBLIC_API_URL` to `https://waitless-api.esdras.tech` and redeploy.

### Email domain (`mail.esdras.tech`, Resend)

| Type | Name | Content | Priority |
|---|---|---|---|
| TXT | `resend._domainkey.mail` | the `p=...` value from Resend > Domains > `mail.esdras.tech` | |
| MX | `send.mail` | `feedback-smtp.sa-east-1.amazonses.com` | 10 |
| TXT | `send.mail` | `v=spf1 include:amazonses.com ~all` | |
| CNAME | `rsend.mail` | `send.forge.rmta.net` | |

Then Resend > Domains > `mail.esdras.tech` > **Verify DNS records**. It can take from minutes to
a few hours.

### Web domain (`lab.esdras.tech/waitless`)

`lab.esdras.tech` already points to the Lab project on Vercel. Add a rewrite there from
`/waitless/:path*` to `https://waitless-esdras.vercel.app/waitless/:path*`. No new DNS record.
Then add `https://lab.esdras.tech` to `WEB_ORIGINS` (already there).

## Other dashboards

| Where | Setting |
|---|---|
| Render > `waitless-api` > Settings > **Health Check Path** | `/actuator/health` |
| [cron-job.org](https://console.cron-job.org) > `waitless-keepalive` | `GET https://waitless-api.esdras.tech/actuator/health` (or the `onrender.com` address until the domain works), every 10 minutes, notify on failure, **enabled** |
| GitHub > repository > Settings > Secrets | Nothing needed: CI runs the tests with Testcontainers |
