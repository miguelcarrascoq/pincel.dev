#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

SERVICE_NAME="pincel-dev.service"

echo "[1/5] Validating git repository..."
if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Error: Not inside a git repository." >&2
  exit 1
fi

echo "[2/5] Validating project structure..."
if [ ! -f "package.json" ] || [ ! -f "next.config.ts" ] && [ ! -f "next.config.js" ]; then
  echo "Error: Missing package.json or next.config in project root." >&2
  exit 1
fi

if command -v systemctl >/dev/null 2>&1; then
  if ! systemctl list-unit-files --full | grep -q "$SERVICE_NAME"; then
    echo "Warning: Service $SERVICE_NAME does not appear to be installed in systemd." >&2
    echo "Continuing anyway. Make sure to install it in /etc/systemd/system/." >&2
  fi
fi

if [ -n "$(git status --porcelain)" ]; then
  echo "Warning: There are uncommitted local changes. Pull will be performed anyway." >&2
fi

echo "[3/5] Updating code (git pull)..."
git pull

echo "[4/5] Installing dependencies and building..."
npm ci
npm run build

echo "[5/5] Restarting service $SERVICE_NAME..."
if command -v systemctl >/dev/null 2>&1; then
  sudo systemctl restart "$SERVICE_NAME"
  echo "Deploy completed. Service restarted."
else
  echo "Warning: systemctl not found. Service was not restarted." >&2
  echo "Run manually: sudo systemctl restart $SERVICE_NAME" >&2
  exit 1
fi
