#!/bin/bash
set -e
ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

echo "======================================================"
echo "  ⚡ INICIANDO JARVIS MONOREPO UNIFICADO ⚡"
echo "======================================================"

mkdir -p .pids

# 1. Gateway dependencies
if [ ! -d "gateway/node_modules" ]; then
  echo "📦 Instalando dependencias de Gateway..."
  (cd gateway && npm install --silent)
fi

# 2. Operator dependencies
if [ ! -d "modules/operator/node_modules" ]; then
  echo "📦 Instalando dependencias de Operator..."
  (cd modules/operator && npm install --silent)
fi

# 3. Security Python venv
if [ ! -d "modules/security/.venv" ]; then
  echo "🐍 Creando venv para Security (Sentinel)..."
  (cd modules/security && python3 -m venv .venv && .venv/bin/pip install --upgrade pip --quiet && .venv/bin/pip install -e . --quiet)
fi

# 4. Web Frontend Build (si no existe dist)
if [ ! -d "web/dist" ]; then
  echo "⚛️ Compilando Frontend Web..."
  (cd web && npm install --silent && npm run build)
fi

# 5. Arrancar servicios de fondo si no están ya en ejecución
# Operator (:3000)
if lsof -iTCP:3000 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "✓ Operator ya activo (:3000)"
else
  echo "▶ Arrancando Operator (:3000)..."
  (cd modules/operator && nohup node server.js > "$ROOT_DIR/.pids/operator.log" 2>&1 & echo $! > "$ROOT_DIR/.pids/operator.pid")
fi

# Security (:8765)
if lsof -iTCP:8765 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "✓ Security ya activo (:8765)"
else
  echo "▶ Arrancando Security (:8765)..."
  (cd modules/security && nohup .venv/bin/uvicorn sentinel.ui.server:app --port 8765 > "$ROOT_DIR/.pids/security.log" 2>&1 & echo $! > "$ROOT_DIR/.pids/security.pid")
fi

# 6. Arrancar Gateway Hub (:4000)
echo "▶ Arrancando Gateway Hub (:4000)..."
(sleep 2 && open "http://localhost:4000") &
cd gateway
exec node server.js
