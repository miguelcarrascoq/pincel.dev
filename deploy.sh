#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

SERVICE_NAME="pincel-dev.service"
# mermaid 12, commander 15, and nanoid 6 need Node 22.12+, 24, or 26+.
# Node 26 LTS is the current production line. Node 20 is EOL.
MIN_NODE_MAJOR=22
MIN_NODE_MINOR=12

require_node() {
  if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
    echo "Error: node and npm must be on PATH. This app requires Node.js 26 LTS, or 22.12+ / 24." >&2
    exit 1
  fi

  local version major minor
  version="$(node -p "process.versions.node")"
  IFS=. read -r major minor _ <<<"$version"

  if [ "$major" -eq 23 ] || [ "$major" -eq 25 ] || [ "$major" -lt "$MIN_NODE_MAJOR" ] || { [ "$major" -eq "$MIN_NODE_MAJOR" ] && [ "$minor" -lt "$MIN_NODE_MINOR" ]; }; then
    echo "Error: Node.js ${version} is not supported. Install Node.js 26 LTS (22.12+ and 24 also work)." >&2
    exit 1
  fi

  echo "Using Node.js ${version} and npm $(npm -v)"
}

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
require_node
# Next writes runtime cache inside .next. If the service runs as root, deploy cannot replace those files.
if [ -d .next ]; then
  foreign="$(find .next ! -user "$(id -un)" -print -quit 2>/dev/null || true)"
  if [ -n "$foreign" ]; then
    echo "Error: .next contains files owned by another user, so next build cannot delete them." >&2
    echo "The service must run as $(id -un). As root, run:" >&2
    echo "  chown -R $(id -un):$(id -un) $(pwd)" >&2
    echo "  cp $(pwd)/pincel-dev.service /etc/systemd/system/$SERVICE_NAME" >&2
    echo "  systemctl daemon-reload" >&2
    exit 1
  fi
fi
# TypeScript is a devDependency, and `next build` typechecks next.config.ts.
# Install it even when NODE_ENV=production would otherwise omit devDependencies.
npm ci --include=dev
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
