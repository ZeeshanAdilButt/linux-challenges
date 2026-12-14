#!/usr/bin/env bash
# Restart the shop worker of challenge 19: stop the old one by the PID in LOGDIR/worker.pid,
# then start a new one, which opens fresh files. Like a service's own restart, it never kills by name.
# Usage: bash challenges/challenge-19-disk-filled-up/restart-worker.sh [LOGDIR]   (default: sandbox/c19/log)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
logdir="${1:-$root/sandbox/c19/log}"
mkdir -p "$logdir"
logdir="$(cd "$logdir" && pwd -P)"
case "$logdir" in
  "$(cd "$root" && pwd -P)/sandbox/c19"*) ;;
  *) echo "refusing: $logdir is outside sandbox/c19" >&2; exit 2 ;;
esac
pidfile="$logdir/worker.pid"
if [[ -f "$pidfile" ]]; then
  old="$(cat "$pidfile")"
  if ps -o command= -p "$old" 2> /dev/null | grep -q lnx-c19-worker; then
    echo "stopping the worker, PID $old"
    kill "$old"
    for _ in $(seq 1 30); do kill -0 "$old" 2> /dev/null || break; sleep 0.1; done
  fi
  rm -f "$pidfile"
fi
nohup node "$here/lnx-c19-worker.mjs" "$logdir" > "$logdir/worker.out" 2>&1 < /dev/null &
for _ in $(seq 1 50); do [[ -s "$pidfile" ]] && break; sleep 0.1; done
echo "shop worker started, PID $(cat "$pidfile")"
