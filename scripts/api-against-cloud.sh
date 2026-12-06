#!/usr/bin/env bash
# Runs the API on this machine against the cloud services in .env (Aiven), with the prod profile.
# Useful to check credentials before a deploy. Never commit .env or .secrets/.
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; source .env; set +a
KAFKA_CA_PEM="$(cat "${KAFKA_CA_PEM_FILE}")"
export KAFKA_CA_PEM SPRING_PROFILES_ACTIVE=prod DEMO_ENABLED="${DEMO_ENABLED:-false}"
exec ./gradlew :apps:api:bootRun --no-configuration-cache
