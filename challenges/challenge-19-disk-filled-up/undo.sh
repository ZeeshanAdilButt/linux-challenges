#!/usr/bin/env bash
# Undo challenge 19: stop every lnx-c19-worker this challenge started, by the PIDs in its pid files.
# Then bash toolkit/cleanup.sh 19 removes sandbox/c19.
# Usage: bash challenges/challenge-19-disk-filled-up/undo.sh
set -euo pipefail
root="$(cd "$(dirname "$0")/../.." && pwd)"
for pidfile in "$root"/sandbox/c19/*/worker.pid "$root"/sandbox/c19/*/*/worker.pid; do
  [[ -f "$pidfile" ]] || continue
  pid="$(cat "$pidfile")"
  if ps -o command= -p "$pid" 2> /dev/null | grep -q lnx-c19-worker; then
    echo "stopping lnx-c19-worker, PID $pid"
    kill "$pid"
  fi
  rm -f "$pidfile"
done
echo "challenge 19: no worker left running"
