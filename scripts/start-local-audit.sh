#!/usr/bin/env bash
# Run in a terminal on the same computer as the TOEFL browser tab.
set -eu
scripts="$(cd "$(dirname "$(realpath "$0")")" && pwd)"
router="${FREELLMAPI_DIR:-$HOME/freellmapi}"
if ! command -v node >/dev/null || ! command -v npm >/dev/null; then
  echo "Open a terminal with Node.js 22 and npm available." >&2
  exit 1
fi
if curl --silent --max-time 3 --output /dev/null http://127.0.0.1:3001/; then
  echo "Using the running FreeLLMAPI instance on port 3001."
  exec node "$scripts/local-review-bridge.mjs"
fi
if [[ ! -f "$router/package.json" || ! -d "$router/node_modules" ]]; then
  echo "Start FreeLLMAPI on port 3001 first, then rerun this command." >&2
  exit 1
fi
node "$scripts/local-review-bridge.mjs" &
bridge=$!
trap 'kill "$bridge" 2>/dev/null || true' EXIT
sleep 1
kill -0 "$bridge" || exit 1
echo "Starting FreeLLMAPI. Wait for port 3001 before connecting in Dev Admin. Ctrl+C stops both."
cd "$router"
npm run dev
