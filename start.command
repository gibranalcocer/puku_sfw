#!/usr/bin/env bash
# One-click launcher for macOS — Puku Prints V3 (NSFW)
# Ports: Postgres 5433 · Redis 6380 · Backend 4001 · Frontend 3001
# Can run alongside V2 (which uses 5432/6379/4000/3000).

set -uo pipefail
cd "$(dirname "$0")"

G='\033[0;32m'; R='\033[0;31m'; Y='\033[1;33m'; B='\033[0;34m'; D='\033[2m'; N='\033[0m'
say()   { printf "${B}▸${N} %s\n" "$*"; }
ok()    { printf "${G}✓${N} %s\n" "$*"; }
warn()  { printf "${Y}!${N} %s\n" "$*"; }
fail()  { printf "${R}✗${N} %s\n" "$*"; }

pause_and_exit() {
  echo
  printf "${D}Press Return to close this window…${N}"
  read -r _
  exit 1
}

clear
cat <<'BANNER'

  ╔════════════════════════════════════════════════╗
  ║                                                ║
  ║    Puku Prints V3 (NSFW) — One-click launcher  ║
  ║                                                ║
  ║    Postgres :5433 · Redis :6380                ║
  ║    Backend  :4001 · Frontend :3001             ║
  ║                                                ║
  ╚════════════════════════════════════════════════╝

BANNER

# ───── 1. Node ─────
if ! command -v node >/dev/null 2>&1; then
  fail "Node.js is not installed."
  echo
  echo "    Install Node.js LTS from https://nodejs.org"
  pause_and_exit
fi
ok "Node $(node -v)"

# ───── 2. Docker ─────
if ! command -v docker >/dev/null 2>&1; then
  fail "Docker Desktop is not installed."
  echo
  echo "    Install from https://www.docker.com/products/docker-desktop"
  pause_and_exit
fi

if ! docker info >/dev/null 2>&1; then
  warn "Docker Desktop is not running. Trying to start it…"
  open -a Docker 2>/dev/null || true
  for i in $(seq 1 60); do
    if docker info >/dev/null 2>&1; then break; fi
    sleep 1
  done
  if ! docker info >/dev/null 2>&1; then
    fail "Docker Desktop didn't become ready within 60 seconds."
    pause_and_exit
  fi
fi
ok "Docker is running"

# ───── 3. .env files ─────
if [ ! -f backend/.env ]; then
  cp backend/.env.example backend/.env
  ok "Created backend/.env"
fi
if [ ! -f frontend/.env.local ]; then
  cp frontend/.env.example frontend/.env.local
  ok "Created frontend/.env.local"
fi

# ───── 4. Postgres + Redis (V3-specific containers) ─────
say "Starting Postgres (:5433) + Redis (:6380)…"
if ! docker compose up -d 2>&1 | tail -5; then
  fail "docker compose failed."
  pause_and_exit
fi

say "Waiting for Postgres to be ready…"
for i in $(seq 1 30); do
  if docker compose exec -T postgres pg_isready -U puku -d puku >/dev/null 2>&1; then
    ok "Postgres ready"
    break
  fi
  if [ "$i" -eq 30 ]; then
    fail "Postgres did not become ready in 30 seconds."
    pause_and_exit
  fi
  sleep 1
done

# ───── 5. Backend deps ─────
# Validate the prisma binary actually works (not just that node_modules dir exists).
# A stale copy from another project will fail this check and trigger a clean reinstall.
PRISMA_OK=0
if [ -d backend/node_modules ]; then
  (cd backend && node node_modules/.bin/prisma --version >/dev/null 2>&1) && PRISMA_OK=1
fi

if [ $PRISMA_OK -eq 0 ]; then
  say "Installing backend dependencies…"
  rm -rf backend/node_modules
  if ! (cd backend && npm install --no-audit --no-fund); then
    fail "Backend install failed."
    pause_and_exit
  fi
fi
ok "Backend dependencies ready"

# ───── 6. DB schema + seed ─────
say "Syncing database schema…"
REPO_ROOT="$(pwd)"

(cd "$REPO_ROOT/backend" && node node_modules/.bin/prisma generate) > /tmp/v3_prisma_gen.log 2>&1
if [ $? -ne 0 ]; then
  fail "prisma generate failed:"
  cat /tmp/v3_prisma_gen.log
  pause_and_exit
fi

(cd "$REPO_ROOT/backend" && node node_modules/.bin/prisma db push --accept-data-loss) > /tmp/v3_prisma_push.log 2>&1
if [ $? -ne 0 ]; then
  fail "prisma db push failed:"
  cat /tmp/v3_prisma_push.log
  pause_and_exit
fi
ok "Schema synced"

say "Seeding demo data (idempotent)…"
if (cd "$REPO_ROOT/backend" && npm run --silent db:seed) > /tmp/v3_seed.log 2>&1; then
  ok "Demo tenant + products + admin user seeded"
else
  warn "Seed had issues — continuing. Run:  cd backend && npm run db:seed"
  cat /tmp/v3_seed.log
fi

# ───── 7. Frontend deps ─────
if [ ! -d frontend/node_modules ]; then
  say "Installing frontend dependencies (first run, ~1–2 minutes)…"
  if ! (cd frontend && npm install --no-audit --no-fund); then
    fail "Frontend install failed."
    pause_and_exit
  fi
fi
ok "Frontend dependencies ready"

# ───── 8. Launch processes ─────
mkdir -p .launcher

for pidfile in .launcher/backend.pid .launcher/frontend.pid; do
  if [ -f "$pidfile" ]; then
    kill "$(cat "$pidfile")" 2>/dev/null || true
    rm -f "$pidfile"
  fi
done

say "Starting backend on :4001…"
( cd backend && npm run dev > ../.launcher/backend.log 2>&1 ) &
echo $! > .launcher/backend.pid

BACKEND_OK=0
for i in $(seq 1 40); do
  if curl -fsS http://localhost:4001/health >/dev/null 2>&1; then BACKEND_OK=1; break; fi
  sleep 1
done
if [ $BACKEND_OK -eq 1 ]; then
  ok "Backend live → http://localhost:4001"
else
  fail "Backend did not start. Last 30 log lines:"
  tail -n 30 .launcher/backend.log
  pause_and_exit
fi

say "Starting frontend on :3001…"
( cd frontend && npm run dev > ../.launcher/frontend.log 2>&1 ) &
echo $! > .launcher/frontend.pid

FRONTEND_OK=0
for i in $(seq 1 60); do
  if curl -fsS http://localhost:3001 >/dev/null 2>&1; then FRONTEND_OK=1; break; fi
  sleep 1
done
if [ $FRONTEND_OK -eq 1 ]; then
  ok "Frontend live → http://localhost:3001"
else
  fail "Frontend did not start. Last 30 log lines:"
  tail -n 30 .launcher/frontend.log
  pause_and_exit
fi

sleep 1
open http://localhost:3001

cat <<INFO

  ──────────────────────────────────────────────────
   V3 Storefront  →  http://localhost:3001
   V3 API         →  http://localhost:4001
   Health check   →  http://localhost:4001/health
   Admin login    →  admin@puku.test  /  Admin12345!
  ──────────────────────────────────────────────────
   V2 still runs on :3000 / :4000 if started there.
  ──────────────────────────────────────────────────

   Live logs are streaming below.
   Press  Ctrl+C  to stop the servers — or close
   this window and double-click  stop.command  later.

INFO

cleanup() {
  echo
  say "Stopping…"
  for pidfile in .launcher/backend.pid .launcher/frontend.pid; do
    if [ -f "$pidfile" ]; then
      kill "$(cat "$pidfile")" 2>/dev/null || true
      rm -f "$pidfile"
    fi
  done
  ok "Servers stopped. (Postgres + Redis still running — run stop.command to stop those too.)"
  exit 0
}
trap cleanup INT TERM

tail -F .launcher/backend.log .launcher/frontend.log
