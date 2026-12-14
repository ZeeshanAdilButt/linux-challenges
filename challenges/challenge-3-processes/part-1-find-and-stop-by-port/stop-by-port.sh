#!/usr/bin/env bash
# Stop the program that listens on a TCP port, politely, with SIGTERM.
# Usage: bash stop-by-port.sh PORT
# 1. Find the PID that listens on PORT. Print a clear message and exit 1 if nothing listens.
# 2. Show that process with ps, so you see what you are about to stop.
# 3. Send it SIGTERM (never SIGKILL in this script).
# 4. Wait up to 5 seconds for it to end. Exit 0 if it ended, or exit 1 and say it ignored SIGTERM.
set -euo pipefail
port="${1:?usage: bash stop-by-port.sh PORT}"

# TODO 1: find the PID. On Linux: ss -Htlnp "sport = :$port". On macOS and Linux: lsof -t -iTCP:"$port" -sTCP:LISTEN
# Careful: set -e stops this script when a command fails, and lsof (or grep) fails when nothing listens.
# End the line with || true, so the script goes on and prints "nothing listens", for example:
#   pid="$(lsof -t -iTCP:"$port" -sTCP:LISTEN 2>/dev/null | head -n 1 || true)"
pid=""

if [[ -z "$pid" ]]; then
  echo "nothing listens on port $port"
  exit 1
fi

# TODO 2: show the process with ps -o pid,ppid,stat,command -p "$pid"

# TODO 3: send SIGTERM to "$pid"

# TODO 4: wait up to 5 seconds. kill -0 "$pid" succeeds while the process is still running.
exit 1
