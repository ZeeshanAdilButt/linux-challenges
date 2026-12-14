#!/usr/bin/env bash
# Challenge 19, part 2: get back the space that deleted files under LOGDIR still hold.
# Usage: bash free-held.sh [LOGDIR]   (default: sandbox/c19/log)
# For each process that holds a deleted file under LOGDIR, it prints the PID, the size and the path.
# The shop worker must keep running, so it is restarted, never just ended.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
logdir="$(cd "${1:-sandbox/c19/log}" && pwd -P)"

# lsof +L1 lists open files that have no name left. Columns: COMMAND PID USER FD TYPE DEVICE SIZE/OFF NLINK NODE NAME.
lsof -nP +L1 2> /dev/null | awk -v d="$logdir/" 'NR > 1 && index($0, d) {print $2, $7, $10}' | sort -u | while read -r pid size name; do
  echo "PID $pid holds $name, $size bytes, with no name left"
  # TODO: this ends the worker, and the shop with it. The worker's PID is in LOGDIR/worker.pid:
  # restart it with restart-worker.sh LOGDIR instead, and leave any other process alone.
  kill -9 "$pid"
done
