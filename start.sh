#!/usr/bin/env bash
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT="${PORT:-8787}"
BIND_HOST="${BIND_HOST:-127.0.0.1}"
PID_FILE="$APP_DIR/.radio-k5.pid"
LOG_FILE="$APP_DIR/.radio-k5.log"
URL="http://$BIND_HOST:$PORT"

if [[ -f "$PID_FILE" ]]; then
  OLD_PID="$(cat "$PID_FILE" 2>/dev/null || true)"
  if [[ -n "${OLD_PID:-}" ]] && kill -0 "$OLD_PID" 2>/dev/null; then
    echo "Radio K5 is already running at $URL"
    echo "PID: $OLD_PID"
    exit 0
  fi
  rm -f "$PID_FILE"
fi

if ! command -v python3 >/dev/null 2>&1; then
  echo "Error: python3 is required to run the self-hosted server." >&2
  exit 1
fi

cd "$APP_DIR"
if command -v setsid >/dev/null 2>&1; then
  setsid python3 -m http.server "$PORT" --bind "$BIND_HOST" </dev/null >"$LOG_FILE" 2>&1 &
else
  nohup python3 -m http.server "$PORT" --bind "$BIND_HOST" </dev/null >"$LOG_FILE" 2>&1 &
fi
SERVER_PID="$!"
echo "$SERVER_PID" > "$PID_FILE"

sleep 0.4
if ! kill -0 "$SERVER_PID" 2>/dev/null; then
  echo "Server failed to start. Check $LOG_FILE" >&2
  rm -f "$PID_FILE"
  exit 1
fi

echo "Radio K5 Synth running."
echo "Open: $URL"
echo "PID: $SERVER_PID"
echo "Log: $LOG_FILE"

if [[ "${OPEN_BROWSER:-0}" == "1" ]]; then
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$URL" >/dev/null 2>&1 || true
  elif command -v open >/dev/null 2>&1; then
    open "$URL" >/dev/null 2>&1 || true
  fi
fi
