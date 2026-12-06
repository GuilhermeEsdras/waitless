#!/usr/bin/env bash
# Puts Waitless to sleep on this machine: stops the local containers, the API, the web dev server
# and the Gradle daemon. Deletes nothing. Start again with scripts/up.sh.
#   scripts/sleep.sh            stop everything of this project
#   scripts/sleep.sh --quit     also quit OrbStack (frees its memory; other projects' containers stop too)
set -uo pipefail
cd "$(dirname "$0")/.."
root=$(pwd)

say() { printf '\033[1;34m==>\033[0m %s\n' "$*"; }

say "Stopping local containers (data kept)"
docker compose -f infra/compose.yaml stop 2>/dev/null || echo "    container runtime not running"

say "Stopping the API and the web dev server of this repository"
pkill -f "tech.esdras.waitless.WaitlessApplication" 2>/dev/null && echo "    API stopped" || echo "    API was not running"
web=false
for pid in $(pgrep -f "next-server|next dev|next start" 2>/dev/null); do
  cwd=$(lsof -a -p "$pid" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p')
  [[ "$cwd" == "$root/apps/web"* ]] && kill "$pid" 2>/dev/null && web=true
done
$web && echo "    web stopped" || echo "    web was not running"

say "Stopping the Gradle daemon"
./gradlew --stop -q 2>/dev/null || true

if [[ "${1:-}" == "--quit" ]]; then
  say "Quitting OrbStack"
  osascript -e 'quit app "OrbStack"' 2>/dev/null || true
fi

say "Asleep. Disk use is unchanged; run scripts/clean.sh to free space."
