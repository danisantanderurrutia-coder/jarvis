#!/bin/bash
# Script de arranque de J.A.R.V.I.S. // Neural Workspace Operator

cd "$(dirname "$0")"

echo "======================================================"
echo "  ⚡ INICIANDO J.A.R.V.I.S. NEURAL OPERATOR ⚡"
echo "======================================================"

# Verificar dependencias
if [ ! -d "node_modules" ]; then
  echo "Instalando dependencias de Node..."
  npm install
fi

# Abrir el navegador automáticamente en macOS
(sleep 1.5 && open "http://localhost:3000") &

# Iniciar servidor
node server.js
