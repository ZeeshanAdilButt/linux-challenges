#!/usr/bin/env bash
# Start lnx-c6-squatter, another program that takes a port before daftar-api can.
# Usage: bash start-squatter.sh [PORT]   (default 3006)
# It writes only in sandbox/c6: squatter.pid and squatter.log. Stop it with: kill "$(cat sandbox/c6/squatter.pid)"
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
port="${1:-3006}"
if [[ ! "$port" =~ ^[0-9]+$ ]] || (( port < 1024 || port > 65535 )); then
  echo "usage: bash start-squatter.sh [PORT], with PORT from 1024 to 65535" >&2
  exit 2
fi
box="$root/sandbox/c6"
mkdir -p "$box"
# It runs from this folder, so ps shows the short name: node lnx-c6-squatter.mjs PORT.
cd "$here"
nohup node lnx-c6-squatter.mjs "$port" > "$box/squatter.log" 2>&1 < /dev/null &
pid=$!
for _ in $(seq 1 50); do
  if grep -q "listening" "$box/squatter.log" 2>/dev/null; then
    echo "$pid" > "$box/squatter.pid"
    echo "Another program now uses port $port. Start daftar-api and read what it says."
    exit 0
  fi
  if ! kill -0 "$pid" 2>/dev/null; then
    echo "The squatter could not start: $(cat "$box/squatter.log")" >&2
    exit 1
  fi
  sleep 0.1
done
echo "The squatter did not start within 5 seconds. See $box/squatter.log" >&2
exit 1
