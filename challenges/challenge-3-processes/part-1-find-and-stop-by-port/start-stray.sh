#!/usr/bin/env bash
# Start a stray server that holds a port and survives a closed terminal.
# Usage: bash start-stray.sh [PORT]   (default 3003)
# It writes only in sandbox/c3: stray.log, stray.pid and, when the server ends, stray.exit.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
port="${1:-3003}"
if [[ ! "$port" =~ ^[0-9]+$ ]] || (( port < 1024 || port > 65535 )); then
  echo "usage: bash start-stray.sh [PORT], with PORT from 1024 to 65535" >&2
  exit 2
fi
box="$root/sandbox/c3"
mkdir -p "$box"
rm -f "$box/stray.exit" "$box/stray.pid"
# A small watcher starts the stray, waits for it and saves its exit status in stray.exit,
# so the test can tell SIGTERM (143) from SIGKILL (137). nohup keeps both alive when the terminal closes.
# It runs from this folder, so ps shows the short name: node lnx-c3-stray.mjs PORT.
cd "$here"
nohup bash -c 'node lnx-c3-stray.mjs "$1" & echo $! > "$2/stray.pid"; wait $!; echo $? > "$2/stray.exit"' \
  lnx-c3-watch "$port" "$box" > "$box/stray.log" 2>&1 < /dev/null &
for _ in $(seq 1 50); do
  if grep -q "listening" "$box/stray.log" 2>/dev/null; then
    echo "A stray server now holds port $port. Find it by its port and stop it with SIGTERM."
    exit 0
  fi
  if [[ -f "$box/stray.exit" ]]; then
    echo "The stray could not start. Is port $port already in use? See $box/stray.log" >&2
    exit 1
  fi
  sleep 0.1
done
echo "The stray did not start within 5 seconds. See $box/stray.log" >&2
exit 1
