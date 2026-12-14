#!/usr/bin/env bash
# Challenge 15: start a worker that ignores SIGTERM, a keeper that starts it again, and a bystander.
# It writes only in sandbox/c15/run-PORT, and it prints nothing about the PIDs: finding them is the job.
# Usage: bash setup.sh [PORT] [BYSTANDER_PORT]   (default 3015 and 3016)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here" && while [[ ! -d toolkit && "$PWD" != / ]]; do cd ..; done; pwd)"
if [[ ! -d "$root/toolkit" ]]; then
  echo "setup.sh: cannot find the repository root (the folder that holds toolkit/)" >&2
  exit 2
fi
port="${1:-3015}"
bport="${2:-3016}"
for p in "$port" "$bport"; do
  if [[ ! "$p" =~ ^[0-9]+$ ]] || (( p < 1024 || p > 65535 )); then
    echo "usage: bash setup.sh [PORT] [BYSTANDER_PORT], each from 1024 to 65535" >&2
    exit 2
  fi
done
box="$root/sandbox/c15/run-$port"
mkdir -p "$box"
if [[ -f "$box/keeper.pid" ]] && kill -0 "$(cat "$box/keeper.pid")" 2>/dev/null; then
  echo "setup.sh: a keeper from an earlier run is still alive (PID $(cat "$box/keeper.pid")). Stop it first." >&2
  exit 1
fi
rm -f "$box"/*.log "$box"/*.pid
cd "$here"
# The programs get the folder as a relative path, so ps shows short command lines.
rel="../../../sandbox/c15/run-$port"
# nohup keeps all three alive when the terminal closes, like programs left behind on a server.
nohup bash lnx-c15-keeper.sh "$port" "$rel" > /dev/null 2>&1 < /dev/null &
echo $! > "$box/keeper.pid"
nohup node lnx-c15-bystander.mjs "$bport" > "$box/bystander.log" 2>&1 < /dev/null &
echo $! > "$box/bystander.pid"
for _ in $(seq 1 50); do
  if grep -q "listening on $port" "$box/worker.log" 2>/dev/null && grep -q "listening" "$box/bystander.log" 2>/dev/null; then
    echo "The orders worker holds port $port and will not stop. A printer queue on port $bport must keep running."
    exit 0
  fi
  sleep 0.1
done
echo "The programs did not start within 5 seconds. Is port $port or $bport in use? See $box/worker.log and $box/bystander.log" >&2
exit 1
