#!/usr/bin/env bash
# Runs the browser checks against a real Strapi with the sample content and a
# production build of the website. Everything it needs is temporary: its own
# database, ports and secrets, so your own content and settings are not touched.
# Extra arguments go to Playwright, for example: npm test -- --headed
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
run="$root/e2e/.run"
rm -rf "$run"
mkdir -p "$run/public/uploads"

secret() { node -e "console.log(require('node:crypto').randomBytes(24).toString('hex'))"; }

export STRAPI_TELEMETRY_DISABLED=true NEXT_TELEMETRY_DISABLED=1
# Strapi reads the database path from its own folder.
export HOST=127.0.0.1 DATABASE_CLIENT=sqlite DATABASE_FILENAME=../e2e/.run/content.db
export PUBLIC_DIR="$run/public"
export STRAPI_PORT=1338 WEB_PORT=3001
export STRAPI_URL="http://localhost:$STRAPI_PORT" CLIENT_URL="http://localhost:$WEB_PORT"
export WEB_ENV_FILE="$run/web.env"
export EDITOR_EMAIL=editor@example.com
for name in API_TOKEN_SALT ADMIN_JWT_SECRET TRANSFER_TOKEN_SALT JWT_SECRET ENCRYPTION_KEY PREVIEW_SECRET REVALIDATE_SECRET; do
  export "$name=$(secret)"
done
export APP_KEYS="$(secret),$(secret)" EDITOR_PASSWORD="Aa1$(secret)"

pids=()
cleanup() {
  status=$?
  for pid in "${pids[@]}"; do
    pkill -P "$pid" 2>/dev/null || true
    kill "$pid" 2>/dev/null || true
  done
  if [ "$status" -ne 0 ]; then
    echo "--- Strapi log"; tail -n 40 "$run/strapi.log" 2>/dev/null || true
    echo "--- Website log"; tail -n 40 "$run/web.log" 2>/dev/null || true
  fi
}
trap cleanup EXIT

wait_for() {
  for _ in $(seq 90); do
    if curl -sf -o /dev/null "$1"; then return 0; fi
    sleep 1
  done
  echo "Nothing answered at $1"
  return 1
}

for port in "$STRAPI_PORT" "$WEB_PORT"; do
  if curl -s -o /dev/null "http://localhost:$port"; then
    echo "Port $port is already in use. Stop what is running there and try again."
    exit 1
  fi
done

# First the public demo: the website alone, with the sample content and no Strapi.
# An empty address also wins from the one in your own web/.env.local.
cd "$root/web"
STRAPI_URL= npm run build > "$run/web.log" 2>&1
STRAPI_URL= ./node_modules/.bin/next start --port "$WEB_PORT" >> "$run/web.log" 2>&1 &
sample=$!
pids+=("$sample")
wait_for "$CLIENT_URL"
(cd "$root/e2e" && npx playwright test --project "sample content" "$@")
kill "$sample"
wait "$sample" 2>/dev/null || true

cd "$root/cms"
PORT="$STRAPI_PORT" node scripts/seed.js > "$run/strapi.log" 2>&1
printf '%s' "$EDITOR_PASSWORD" | npx --no strapi admin:create-user --firstname=Editor --email="$EDITOR_EMAIL" --password-stdin >> "$run/strapi.log" 2>&1
PORT="$STRAPI_PORT" ./node_modules/.bin/strapi develop --no-watch-admin >> "$run/strapi.log" 2>&1 &
pids+=($!)
wait_for "$STRAPI_URL/_health"

set -a; . "$WEB_ENV_FILE"; set +a
cd "$root/web"
npm run build > "$run/web.log" 2>&1
./node_modules/.bin/next start --port "$WEB_PORT" >> "$run/web.log" 2>&1 &
pids+=($!)
wait_for "$CLIENT_URL"

cd "$root/e2e"
npx playwright test --project editor --project hiker "$@"
