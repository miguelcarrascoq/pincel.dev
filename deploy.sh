#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

SERVICE_NAME="pincel-dev.service"

echo "[1/5] Validando repositorio git..."
if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Error: No se está dentro de un repositorio git." >&2
  exit 1
fi

echo "[2/5] Validando estructura del proyecto..."
if [ ! -f "package.json" ] || [ ! -f "next.config.ts" ] && [ ! -f "next.config.js" ]; then
  echo "Error: Falta package.json o next.config en la raíz del proyecto." >&2
  exit 1
fi

if command -v systemctl >/dev/null 2>&1; then
  if ! systemctl list-unit-files --full | grep -q "$SERVICE_NAME"; then
    echo "Advertencia: El servicio $SERVICE_NAME no parece estar instalado en systemd." >&2
    echo "Continuando de todos modos. Asegúrate de instalarlo en /etc/systemd/system/." >&2
  fi
fi

if [ -n "$(git status --porcelain)" ]; then
  echo "Advertencia: Hay cambios locales sin commitear. Se hará pull de todos modos." >&2
fi

echo "[3/5] Actualizando código (git pull)..."
git pull

echo "[4/5] Instalando dependencias y construyendo..."
npm ci
npm run build

echo "[5/5] Reiniciando servicio $SERVICE_NAME..."
if command -v systemctl >/dev/null 2>&1; then
  sudo systemctl restart "$SERVICE_NAME"
  echo "Despliegue completado. Servicio reiniciado."
else
  echo "Advertencia: systemctl no encontrado. No se reinició el servicio." >&2
  echo "Ejecuta manualmente: sudo systemctl restart $SERVICE_NAME" >&2
  exit 1
fi
