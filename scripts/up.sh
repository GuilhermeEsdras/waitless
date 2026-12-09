#!/usr/bin/env bash
# Wakes Waitless up for local development: starts the containers and installs web dependencies.
# Then run the API and the web in two terminals (printed at the end).
set -euo pipefail
cd "$(dirname "$0")/.."

say() { printf '\033[1;34m==>\033[0m %s\n' "$*"; }

if ! docker info >/dev/null 2>&1; then
  say "Starting OrbStack"
  open -a OrbStack 2>/dev/null || { echo "Start your container runtime and run this again." >&2; exit 1; }
  until docker info >/dev/null 2>&1; do sleep 2; done
fi

say "Starting PostgreSQL, Kafka, Schema Registry and Mailpit"
docker compose -f infra/compose.yaml up -d postgres kafka schema-registry mailpit

say "Checking JDK 25 and Node 24"
command -v mise >/dev/null && mise install -q || echo "    mise not found: install JDK 25 and Node 24 yourself"

if [[ ! -d apps/web/node_modules ]]; then
  say "Installing web dependencies"
  corepack enable >/dev/null 2>&1 || true
  pnpm --dir apps/web install
fi

cat <<'NEXT'

Now, in two terminals:
  ./gradlew :apps:api:bootRun        API  http://localhost:8080
  pnpm --dir apps/web dev            web  http://localhost:3000/waitless

Other devices on your Wi-Fi: docs/en/LOCAL-DEV.md, section 5.
NEXT
