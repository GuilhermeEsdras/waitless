#!/usr/bin/env bash
# Writes the secret Render variables from the local .env into .secrets/render.env (gitignored),
# ready for Render's "Add from .env" box. Prints key names only, never values.
set -euo pipefail
cd "$(dirname "$0")/.."

keys=(
  SPRING_DATASOURCE_URL SPRING_DATASOURCE_USERNAME SPRING_DATASOURCE_PASSWORD
  KAFKA_USERNAME KAFKA_PASSWORD SCHEMA_REGISTRY_USER_INFO
  TOKEN_PEPPER GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET RESEND_API_KEY
)

[[ -f .env ]] || { echo "Missing .env (copy .env.example first)" >&2; exit 1; }
mkdir -p .secrets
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

echo "Wrote $out. Paste it in Render: waitless-api > Environment > Add from .env."
