<a id="top"></a>

<p align="center">
  <a href="../README.md">
    <img src="../docs/brand/assets/icon.svg" alt="Waitless" width="38">
  </a>
</p>

<h1 align="center">scripts</h1>

<p align="center">
  <strong>Safe, one-command shell helpers for booting the stack, reclaiming gigabytes of cache, and verifying cloud credentials.</strong>
</p>

<p align="center">
  <img alt="GNU Bash" src="https://img.shields.io/badge/GNU_Bash-4EAA25?style=flat-square&logo=gnubash&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white">
  <img alt="mise" src="https://img.shields.io/badge/mise-JDK_25_%2B_Node_24-0e1525?style=flat-square">
  <img alt="Render" src="https://img.shields.io/badge/Render_Env-000000?style=flat-square&logo=render&logoColor=white">
  <img alt="Aiven" src="https://img.shields.io/badge/Aiven_Test-FF3554?style=flat-square&logo=aiven&logoColor=white">
</p>

<p align="center">
  📍 <a href="../README.md">Waitless</a> / <strong>scripts</strong> · Step 7 of 8<br>
  <a href="../apps/api/README.md">api</a> · <a href="../apps/web/README.md">web</a> · <a href="../contracts/README.md">contracts</a> · <a href="../design/README.md">design</a> · <a href="../build-logic/README.md">build-logic</a> · <a href="../infra/README.md">infra</a> · <strong>scripts</strong> · <a href="../docs/README.md">docs</a>
</p>

---

## Table of Contents

- [Why this folder exists](#why-this-folder-exists)
- [Daily developer loop](#daily-developer-loop)
- [Script reference](#script-reference)
- [Usage cookbook](#usage-cookbook)
- [Safety guarantees](#safety-guarantees)

## Why this folder exists

Every polyglot repo eventually builds up "tribal knowledge": which Docker command boots Kafka, how
to quit OrbStack when you close the laptop, how to run locally against Aiven TLS certificates, or how
to export secrets to Render without accidentally leaking a password in terminal logs.

`scripts` encodes all of that into five small Bash utilities. You can run any of them from anywhere:
every script `cd`s to the repository root first.

## Daily developer loop

```mermaid
flowchart LR
  Start["./scripts/up.sh<br/>Runtime + Compose + mise + pnpm"] --> Code["Code & Run<br/>bootRun + pnpm dev"]
  Code --> Sleep["./scripts/sleep.sh<br/>Stop stack, keep data"]
  Code --> Clean["./scripts/clean.sh<br/>Move build artifacts to Trash"]

  Env[".env (local secrets)"] --> Render["./scripts/render-env.sh<br/>Writes .secrets/render.env"]
  Env --> Cloud["./scripts/api-against-cloud.sh<br/>Local API on Aiven prod"]
```

## Script reference

| Script | What it does | Flags & env options |
|---|---|---|
| [`up.sh`](up.sh) | Starts container runtime, brings up Compose services, checks `mise`, installs `apps/web` deps | *(none)* |
| [`sleep.sh`](sleep.sh) | Stops containers, API, Next.js dev server, and Gradle daemon while keeping Postgres data | `--quit` also shuts down OrbStack |
| [`clean.sh`](clean.sh) | Moves rebuildable outputs (`build/`, `.next/`, `node_modules/`) to Trash to free disk space | `--yes` (skip prompt), `--purge` (delete permanently), `--deep` (clears Gradle/pnpm/Docker caches) |
| [`api-against-cloud.sh`](api-against-cloud.sh) | Boots `apps/api` locally with `prod` profile pointing at Aiven & `.env` credentials | `DEMO_ENABLED=true` runs the `DEMO42` bot |
| [`render-env.sh`](render-env.sh) | Extracts secret env vars from `.env` into gitignored `.secrets/render.env` (`chmod 600`) | Prints only key names (`ok` / `missing`), never values |

## Usage cookbook

```bash
# Morning boot: containers + tools ready in seconds
./scripts/up.sh

# Test cloud Aiven PostgreSQL + Kafka + SASL credentials from your laptop
DEMO_ENABLED=false ./scripts/api-against-cloud.sh

# Export secret keys for Render "Add from .env" without echoing values
./scripts/render-env.sh

# Done for the day: pause containers cleanly
./scripts/sleep.sh --quit
```

<details>
<summary>🛡️ How scripts/render-env.sh protects your secrets</summary>

From [`render-env.sh`](render-env.sh): output file permissions are locked to `600`, written into
gitignored `.secrets/render.env`, and only key presence is echoed:

```bash
out=.secrets/render.env
: > "$out"
chmod 600 "$out"

for key in "${keys[@]}"; do
  line=$(grep -E "^${key}=" .env | tail -n 1 || true)
  if [[ -n "$line" && -n "${line#*=}" ]]; then
    echo "$line" >> "$out"
    echo "  ok       $key"
  else
    echo "  missing  $key"
  fi
done
```

</details>

## Safety guarantees

- None of the scripts ever modify source code, `.env`, `.secrets/`, or Git history.
- `clean.sh` moves targets to the system Trash by default so an accidental clean is reversible (pass `--purge` only when you want immediate deletion).

---

<table width="100%">
  <tr>
    <td align="left" width="33%"><a href="../infra/README.md">← Previous: infra</a></td>
    <td align="center" width="34%"><a href="../README.md">⌂ Repository Home</a> · <a href="#top">↑ Back to top</a></td>
    <td align="right" width="33%"><a href="../docs/README.md">Next: docs →</a></td>
  </tr>
</table>
