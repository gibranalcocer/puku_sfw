#!/usr/bin/env bash
# Stops the backend, frontend, Postgres, and Redis. Double-click in Finder.

set -uo pipefail
cd "$(dirname "$0")"

G='\033[0;32m'; B='\033[0;34m'; D='\033[2m'; N='\033[0m'
say()  { printf "${B}▸${N} %s\n" "$*"; }
ok()   { printf "${G}✓${N} %s\n" "$*"; }

clear
echo
echo "  Stopping Puku Prints…"
echo

# ── kill tracked PIDs ──
for pidfile in .launcher/backend.pid .launcher/frontend.pid; do
  if [ -f "$pidfile" ]; then
    pid=$(cat "$pidfile")
    if kill "$pid" 2>/dev/null; then
      ok "Stopped PID $pid ($(basename "$pidfile" .pid))"
    fi
    rm -f "$pidfile"
  fi
done

# ── belt-and-braces: kill any stragglers ──
pkill -f "tsx watch src/index.ts" 2>/dev/null && ok "Stopped backend (tsx watcher)" || true
pkill -f "next-server" 2>/dev/null && ok "Stopped frontend (next-server)" || true
pkill -f "next dev" 2>/dev/null && ok "Stopped frontend (next dev)" || true

# ── stop containers ──
if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  say "Stopping Postgres + Redis…"
  if docker compose down >/dev/null 2>&1; then
    ok "Containers stopped (data preserved in Docker volumes)"
  fi
fi

echo
echo "  All done."
printf "${D}Press Return to close this window…${N}"
read -r _
