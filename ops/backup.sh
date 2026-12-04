#!/bin/bash
#
# Nightly FMCSpot backup.
#
# Dumps the database and the uploaded-file directory, then VERIFIES the dump by
# restoring it into a scratch database. A dump that cannot be restored is not a
# backup, so a failed verification deletes the dump and exits non-zero — that
# way a broken backup is loud instead of silent.
#
# Usage:  ops/backup.sh
# Cron:   0 3 * * *  /Users/fmcadvisorsmini1/FMCSpot/ops/backup.sh >> /tmp/fmcspot-backup.log 2>&1

set -uo pipefail

ROOT="$HOME/FMCSpot"
BACKUP_DIR="${BACKUP_DIR:-$ROOT/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
CONTAINER="fmcspot-postgres-1"
DB_NAME="fmcsport"
DB_USER="fmcsport_prod"
VERIFY_DB="fmcsport_verify"

export PATH=/Applications/Docker.app/Contents/Resources/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin

STAMP="$(date +%Y%m%d-%H%M%S)"
DB_FILE="$BACKUP_DIR/db-$STAMP.sql.gz"
FILES_FILE="$BACKUP_DIR/files-$STAMP.tar.gz"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"; }
fail() { log "FAILED: $*"; exit 1; }

mkdir -p "$BACKUP_DIR"

# ─── 1. Database dump ─────────────────────────────────────
log "Dumping database $DB_NAME"
if ! docker exec "$CONTAINER" pg_dump -U "$DB_USER" -d "$DB_NAME" --clean --if-exists \
     | gzip > "$DB_FILE"; then
  rm -f "$DB_FILE"
  fail "pg_dump returned an error"
fi

# A gzip file that is empty or tiny means the dump did not really happen.
DB_BYTES=$(stat -f%z "$DB_FILE" 2>/dev/null || echo 0)
if [ "$DB_BYTES" -lt 1000 ]; then
  rm -f "$DB_FILE"
  fail "dump is only ${DB_BYTES} bytes — refusing to keep it"
fi
log "Database dump: $DB_FILE ($(du -h "$DB_FILE" | cut -f1))"

# ─── 2. Uploaded files ────────────────────────────────────
STORAGE_DIR="$ROOT/backend/storage"
if [ -d "$STORAGE_DIR" ]; then
  log "Archiving uploaded files"
  tar czf "$FILES_FILE" -C "$STORAGE_DIR" . 2>/dev/null || true
  log "Files archive: $FILES_FILE ($(du -h "$FILES_FILE" | cut -f1))"
else
  log "No storage directory; skipping file archive"
fi

# ─── 3. Verify the dump actually restores ─────────────────
log "Verifying the dump restores"
docker exec "$CONTAINER" psql -U "$DB_USER" -d postgres -q \
  -c "DROP DATABASE IF EXISTS $VERIFY_DB;" \
  -c "CREATE DATABASE $VERIFY_DB;" >/dev/null 2>&1 \
  || fail "could not create the verification database"

if ! gunzip -c "$DB_FILE" | docker exec -i "$CONTAINER" psql -U "$DB_USER" -d "$VERIFY_DB" -q >/dev/null 2>&1; then
  docker exec "$CONTAINER" psql -U "$DB_USER" -d postgres -q -c "DROP DATABASE IF EXISTS $VERIFY_DB;" >/dev/null 2>&1
  rm -f "$DB_FILE"
  fail "the dump did not restore — deleted it so it cannot be mistaken for a good backup"
fi

# Confirm the restored database actually has our tables.
TABLES=$(docker exec "$CONTAINER" psql -U "$DB_USER" -d "$VERIFY_DB" -t -A \
  -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public';" 2>/dev/null)
docker exec "$CONTAINER" psql -U "$DB_USER" -d postgres -q -c "DROP DATABASE IF EXISTS $VERIFY_DB;" >/dev/null 2>&1

if [ "${TABLES:-0}" -lt 5 ]; then
  rm -f "$DB_FILE"
  fail "restored database has only ${TABLES} tables — looks wrong"
fi
log "Verified: restored cleanly with $TABLES tables"

# ─── 4. Retention ─────────────────────────────────────────
log "Pruning backups older than $RETENTION_DAYS days"
find "$BACKUP_DIR" -name 'db-*.sql.gz' -mtime "+$RETENTION_DAYS" -delete 2>/dev/null
find "$BACKUP_DIR" -name 'files-*.tar.gz' -mtime "+$RETENTION_DAYS" -delete 2>/dev/null

KEPT=$(find "$BACKUP_DIR" -name 'db-*.sql.gz' | wc -l | tr -d ' ')
log "Done. $KEPT database backup(s) retained in $BACKUP_DIR"
