#!/bin/bash
# Performance Marketing Platform - Starter

echo "╔══════════════════════════════════════════════════╗"
echo "║   Performance Marketing Platform                  ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Kill any previous instances
kill $(lsof -t -i:3001) 2>/dev/null || true
kill $(lsof -t -i:5173) 2>/dev/null || true
sleep 1

echo "→ Starte Backend auf Port 3001..."
cd "$ROOT_DIR/backend"
npm run dev > /tmp/pm-backend.log 2>&1 &
BACKEND_PID=$!

# Wait for backend to be ready
for i in {1..20}; do
  if curl -s http://localhost:3001/api/health > /dev/null 2>&1; then
    echo "✓ Backend läuft (PID $BACKEND_PID)"
    break
  fi
  sleep 1
done

echo "→ Starte Frontend auf Port 5173..."
cd "$ROOT_DIR/frontend"
npm run dev -- --host 0.0.0.0 > /tmp/pm-frontend.log 2>&1 &
FRONTEND_PID=$!
sleep 3

echo "✓ Frontend läuft (PID $FRONTEND_PID)"
echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║  Plattform erreichbar unter:                      ║"
echo "║  http://localhost:5173                            ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""
echo "Zum Beenden: Ctrl+C"
echo ""

# Keep running and show logs
trap "echo ''; echo 'Beende...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM
wait
