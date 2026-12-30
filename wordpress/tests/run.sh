#!/bin/sh
# Tests the plugin in WordPress Playground. Usage: run.sh [WORDPRESS_VERSION] [PHP_VERSION] [SCREENSHOT_FOLDER]
set -eu
cd "$(dirname "$0")"
[ -d node_modules ] || npm install --no-audit --no-fund --no-package-lock
npx playwright install chromium-headless-shell | tail -1
port=9417
log=$(mktemp)
npx @wp-playground/cli server --port=$port --wp="${1:-latest}" --php="${2:-8.3}" \
  --mount="$PWD/../buscano-badge:/wordpress/wp-content/plugins/buscano-badge" --blueprint=blueprint.json >"$log" 2>&1 &
server=$!
trap 'kill $server 2>/dev/null; rm -f "$log"' EXIT
i=0
until curl -sf -o /dev/null "http://127.0.0.1:$port/badge/"; do
  i=$((i + 1))
  [ $i -lt 60 ] || { cat "$log"; exit 1; }
  sleep 2
done
node site.mjs "http://127.0.0.1:$port" ${3:-}
