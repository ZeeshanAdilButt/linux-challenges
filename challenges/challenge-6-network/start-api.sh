#!/usr/bin/env bash
# Start daftar-api in the background with the settings in an env file, the way a service would.
# Usage: bash challenges/challenge-6-network/start-api.sh PATH/TO/api.env
# It reads only two lines of the file, PORT=... and HOST=..., and writes only in sandbox/c6:
# api.pid (the server's PID) and api.log (what the server printed).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
env_file="${1:-}"
if [[ -z "$env_file" || ! -f "$env_file" ]]; then
  echo "usage: bash challenges/challenge-6-network/start-api.sh PATH/TO/api.env" >&2
  exit 2
fi
box="$root/sandbox/c6"
mkdir -p "$box"

port=""
host=""
while IFS= read -r line; do
  line="${line%$'\r'}"
  case "$line" in
    PORT=*) port="${line#PORT=}" ;;
    HOST=*) host="${line#HOST=}" ;;
  esac
done < "$env_file"
port="${port//[\"\' ]/}"
host="${host//[\"\' ]/}"
if [[ ! "$port" =~ ^[0-9]+$ ]]; then
  echo "$env_file has no line PORT=NUMBER" >&2
  exit 2
fi

if [[ -f "$box/api.pid" ]] && kill -0 "$(cat "$box/api.pid")" 2>/dev/null; then
  echo "daftar-api is already running as PID $(cat "$box/api.pid"). Stop it first: kill $(cat "$box/api.pid")" >&2
  exit 1
fi
rm -f "$box/api.pid"

# An empty HOST is left out, so daftar-api uses its own default, 127.0.0.1.
if [[ -n "$host" ]]; then
  HOST="$host" PORT="$port" DATA_DIR="$box/data" nohup node "$root/daftar-api/server.mjs" > "$box/api.log" 2>&1 < /dev/null &
else
  env -u HOST PORT="$port" DATA_DIR="$box/data" nohup node "$root/daftar-api/server.mjs" > "$box/api.log" 2>&1 < /dev/null &
fi
pid=$!
for _ in $(seq 1 50); do
  if grep -q "listening on" "$box/api.log" 2>/dev/null; then
    echo "$pid" > "$box/api.pid"
    grep "listening on" "$box/api.log"
    echo "Stop it with: kill $pid"
    exit 0
  fi
  if ! kill -0 "$pid" 2>/dev/null; then
    echo "daftar-api did not start. It said:" >&2
    sed 's/^/  /' "$box/api.log" >&2
    exit 1
  fi
  sleep 0.1
done
echo "daftar-api did not say it was listening within 5 seconds. See $box/api.log" >&2
kill "$pid" 2>/dev/null || true
exit 1
