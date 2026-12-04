#!/bin/bash
# Start every FMCSpot service. Safe to run repeatedly.
# Secrets live in ops/env.production (mode 600) and never appear on a command line.
set -u

ROOT="$HOME/FMCSpot"
LOCK=/tmp/fmcspot-start.lock

# Prevent overlapping runs (launchd KeepAlive can fire while a start is in flight).
if ! mkdir "$LOCK" 2>/dev/null; then
  echo "[start-all] Another start is already running; exiting."
  exit 0
fi
trap "rmdir $LOCK" EXIT

# shellcheck source=/dev/null
source "$ROOT/ops/env.production"

echo "[start-all] Postgres"
docker compose -f "$ROOT/docker-compose.prod.yml" up -d postgres
for i in $(seq 1 30); do
  if docker exec fmcspot-postgres-1 pg_isready -U fmcsport_prod -d fmcsport >/dev/null 2>&1; then
    echo "[start-all] Postgres ready"; break
  fi
  sleep 1
done

# Only start a service if its port is free, so a re-run does not double-start.
port_in_use() { lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }

if port_in_use "$PORT"; then
  echo "[start-all] Backend already listening on $PORT"
else
  echo "[start-all] Backend"
  cd "$ROOT/backend"
  nohup npx tsx src/server.ts > /tmp/backend.log 2>&1 &
fi

if port_in_use "$FRONTEND_PORT"; then
  echo "[start-all] Frontend already listening on $FRONTEND_PORT"
else
  echo "[start-all] Frontend"
  cd "$ROOT/frontend"
  PORT="$FRONTEND_PORT" nohup npx next start > /tmp/frontend-prod.log 2>&1 &
fi

echo "[start-all] Waiting for health"
for i in $(seq 1 40); do
  if curl -sf "http://localhost:$PORT/health" >/dev/null 2>&1; then
    echo "[start-all] Backend healthy"; break
  fi
  sleep 1
done

echo "[start-all] Tailscale HTTPS"
/Applications/Tailscale.app/Contents/MacOS/tailscale serve --bg "http://localhost:$FRONTEND_PORT" >/dev/null 2>&1 || true

echo "[start-all] Done"
