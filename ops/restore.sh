#!/bin/bash
#
# Restore FMCSpot from a backup.
#
# Usage:
#   ops/restore.sh                      # restore the most recent backup
#   ops/restore.sh backups/db-....sql.gz  # restore a specific dump
#
# This OVERWRITES the live database. It asks for confirmation unless FORCE=1.

set -uo pipefail

ROOT="$HOME/FMCSpot"
BACKUP_DIR="${BACKUP_DIR:-$ROOT/backups}"
CONTAINER="fmcspot-postgres-1"
DB_NAME="fmcsport"
DB_USER="fmcsport_prod"

export PATH=/Applications/Docker.app/Contents/Resources/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }
fail() { log "FAILED: $*"; exit 1; }

# ─── Pick the dump ────────────────────────────────────────
DUMP="${1:-}"
if [ -z "$DUMP" ]; then
  DUMP=$(find "$BACKUP_DIR" -name 'db-*.sql.gz' -type f 2>/dev/null | sort | tail -1)
  [ -n "$DUMP" ] || fail "no backups found in $BACKUP_DIR"
  log "Using the most recent backup: $DUMP"
fi
[ -f "$DUMP" ] || fail "no such file: $DUMP"

# ─── Confirm ──────────────────────────────────────────────
if [ "${FORCE:-0}" != "1" ]; then
  echo
  echo "This will REPLACE the live database '$DB_NAME' with:"
  echo "  $DUMP"
  echo
  read -r -p "Type 'restore' to continue: " ANSWER
  [ "$ANSWER" = "restore" ] || { log "Aborted."; exit 0; }
fi

# ─── Safety copy of the current state ─────────────────────
# Even a restore can be a mistake, so keep what is there now.
SAFETY="$BACKUP_DIR/pre-restore-$(date +%Y%m%d-%H%M%S).sql.gz"
log "Saving the current database to $SAFETY first"
docker exec "$CONTAINER" pg_dump -U "$DB_USER" -d "$DB_NAME" --clean --if-exists \
  | gzip > "$SAFETY" || fail "could not snapshot the current database"

# ─── Restore ──────────────────────────────────────────────
log "Restoring"
if ! gunzip -c "$DUMP" | docker exec -i "$CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -q; then
  fail "restore failed — the current database is untouched in $SAFETY"
fi

TABLES=$(docker exec "$CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -t -A \
  -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public';" 2>/dev/null)
log "Restored. $TABLES tables present."

# ─── Restart the backend so it drops stale connections ────
log "Restarting the backend"
launchctl kickstart -k "gui/$(id -u)/com.fmcspot.backend" >/dev/null 2>&1 || true
sleep 8
if curl -sf http://localhost:8500/health >/dev/null 2>&1; then
  log "Backend healthy after restore."
else
  log "WARNING: backend did not report healthy — check /tmp/backend.err"
fi

log "Restore complete. Pre-restore snapshot kept at $SAFETY"
