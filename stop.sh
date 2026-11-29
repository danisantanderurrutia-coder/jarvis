#!/bin/bash
ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"
for f in .pids/*.pid; do
  if [ -f "$f" ]; then
    kill "$(cat "$f")" 2>/dev/null && rm "$f"
  fi
done
pkill -f "node server.js" 2>/dev/null || true
pkill -f "uvicorn sentinel.ui.server:app" 2>/dev/null || true
echo "✓ Todos los servicios de Jarvis detenidos."
