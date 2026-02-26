#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
export PORT=3010
exec node_modules/.bin/next start -p 3010
