# Deployment

FMCSpot runs on a single Mac Mini (`fmcs-mini`). This document covers how the
services start, how to recover them, and how to deploy a change.

## Services

| Service | Port | Managed by |
|---|---|---|
| Postgres 16 (Docker) | 5433 | `docker compose` |
| Backend (Fastify) | 8500 | `com.fmcspot.backend` LaunchAgent |
| Frontend (Next.js) | 8081 | `com.fmcspot.frontend` LaunchAgent |
| HTTPS | 443 | `tailscale serve` |

The app is reachable at `https://fmcs-mac-mini.tail5a2e6b.ts.net` (tailnet only).

## Auto-start

Two LaunchAgents in `~/Library/LaunchAgents/` start the backend and frontend at
login and **restart them if they crash** (`KeepAlive`). The plists are versioned
in `ops/launchd/`.

```bash
# Install (or reinstall) the agents
cp ops/launchd/*.plist ~/Library/LaunchAgents/
launchctl load ~/Library/LaunchAgents/com.fmcspot.backend.plist
launchctl load ~/Library/LaunchAgents/com.fmcspot.frontend.plist

# Check status — the second column is the last exit code (0 = healthy)
launchctl list | grep fmcspot
```

Postgres is started by `ops/start-all.sh`, which the backend agent's environment
expects to be running. After a reboot, run `ops/start-all.sh` once (or add it to
the login items) to bring Postgres up.

## Secrets

Secrets live in `ops/env.production` (mode 600, git-ignored). Both the
LaunchAgents and `start-all.sh` source that file, so **no secret ever appears on
a command line** — which keeps them out of `ps` output and shell history.

```bash
cp ops/env.production.example ops/env.production
# fill in real values, then:
chmod 600 ops/env.production
```

## Deploying a change

```bash
# 1. Backend — the agent restarts it automatically on file change? No: restart it.
launchctl kickstart -k gui/$(id -u)/com.fmcspot.backend

# 2. Frontend — rebuild, then restart
cd frontend && npx next build
launchctl kickstart -k gui/$(id -u)/com.fmcspot.frontend
```

## Health checks

```bash
curl -s http://localhost:8500/health          # {"status":"ok",...}
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8081/deals
tail -f /tmp/backend.log /tmp/frontend-prod.log
```

## Database

```bash
cd backend
npm run db:push     # apply schema changes
npm run db:seed     # idempotent: default pipeline + 6 stages
npm run db:studio   # browse the data
```

## Backups

A LaunchAgent (`com.fmcspot.backup`) runs `ops/backup.sh` **nightly at 03:00**.
It dumps the database, archives uploaded files, and then **verifies the dump by
restoring it into a scratch database** — a dump that cannot be restored is
deleted and the run exits non-zero, so a broken backup is loud rather than silent.

Backups land in `~/FMCSpot/backups/` and are kept for 30 days.

```bash
# Run one now
ops/backup.sh

# Restore the most recent backup (asks for confirmation)
ops/restore.sh

# Restore a specific dump, no prompt
FORCE=1 ops/restore.sh backups/db-20261204-152940.sql.gz

# Check the last run
tail -20 /tmp/fmcspot-backup.log
```

`restore.sh` always snapshots the current database to `pre-restore-*.sql.gz`
before overwriting it, so a mistaken restore is itself recoverable.

**Verified:** a company was created, backed up, deleted, and then recovered by
running `restore.sh` — the record came back and the backend returned to healthy.

## Known gaps

- **Backups are local only.** They live on the same disk as the database, so a
  disk failure loses both. Off-site copies are tracked in issue #21.
- **No uptime monitoring.** Tracked in issue #23.
- **Tailnet-only.** No public URL yet; tracked in issue #24.
