#!/usr/bin/env bash
# Frees disk space used by Waitless when it is not in use. Only removes things that are rebuilt or
# downloaded again on the next run. Never touches source code, .env, .secrets/ or Git history.
#
#   scripts/clean.sh            project outputs + local Docker data and images  (to the Trash)
#   scripts/clean.sh --deep     also global Gradle cache, unused pnpm packages, Docker build cache
#   add --purge                 delete files right away instead of moving them to the Trash
#   add --yes                   don't ask for confirmation
#
# To come back: mise install, then docs/en/LOCAL-DEV.md section 3 (first run downloads again).
set -uo pipefail
cd "$(dirname "$0")/.."

deep=false; purge=false; yes=false
for arg in "$@"; do
  case "$arg" in
    --deep) deep=true ;;
    --purge) purge=true ;;
    --yes|-y) yes=true ;;
    *) echo "Unknown option: $arg" >&2; exit 2 ;;
  esac
done

say() { printf '\033[1;34m==>\033[0m %s\n' "$*"; }
size() { du -sh "$@" 2>/dev/null | awk '{print "    " $1 "\t" $2}'; }

paths=(apps/web/node_modules apps/web/.next apps/web/app/tokens.css apps/web/tsconfig.tsbuildinfo
       apps/api/build build build-logic/build build-logic/.gradle .gradle .kotlin apps/api/.kotlin)
existing=()
for p in "${paths[@]}"; do [[ -e "$p" ]] && existing+=("$p"); done

say "Project files that will be removed"
[[ ${#existing[@]} -gt 0 ]] && size "${existing[@]}" || echo "    nothing"
docker_on=false
if docker info >/dev/null 2>&1; then
  docker_on=true
  say "Docker: containers, volumes (local test database) and images of infra/compose.yaml,"
  echo "    plus waitless-api:local and the Testcontainers images"
fi
if $deep; then
  say "Deep: shared caches (other projects download them again too)"
  size ~/.gradle/caches
  echo "    pnpm: packages no project uses anymore"
  $docker_on && echo "    Docker build cache (all projects)"
fi
$purge && echo "Files will be deleted permanently." || echo "Files go to the Trash: empty it to get the space back."

if ! $yes; then
  read -r -p "Continue? [y/N] " answer
  [[ "$answer" =~ ^[YySs]$ ]] || { echo "Nothing removed."; exit 0; }
fi

scripts/sleep.sh >/dev/null 2>&1 || true

remove() {
  local target="$1"
  [[ -e "$target" ]] || return 0
  if $purge; then
    rm -rf "$target"
  else
    local name; name="waitless-$(basename "$target")-$(date +%Y%m%d%H%M%S)"
    mv "$target" "$HOME/.Trash/$name"
  fi
}

say "Removing project outputs"
for p in "${existing[@]}"; do remove "$p"; done

if $docker_on; then
  say "Removing Docker containers, volumes and images"
  docker compose -f infra/compose.yaml down -v --rmi all --remove-orphans 2>/dev/null || true
  docker image rm -f waitless-api:local apache/kafka-native:4.1.1 testcontainers/ryuk:0.14.0 postgres:18-alpine 2>/dev/null || true
fi

if $deep; then
  say "Removing shared caches"
  remove "$HOME/.gradle/caches"
  command -v pnpm >/dev/null && pnpm store prune >/dev/null 2>&1 || true
  $docker_on && docker builder prune -af >/dev/null 2>&1 || true
fi

say "Done. Left on disk: $(du -sh . 2>/dev/null | cut -f1) in this folder."
$purge || echo "    Empty the Trash to free the space."
