#!/usr/bin/env bash
# The keeper for challenge 15: it starts the worker, waits for it, and starts it again one second
# after it ends. It writes how each run ended to keeper.log. Usage: bash lnx-c15-keeper.sh PORT BOX
port="$1"
box="$2"
cd "$(dirname "$0")"
while true; do
  node lnx-c15-worker.mjs "$port" "$box/worker.log"
  status=$?
  echo "$(date -u +%H:%M:%S) worker ended with status $status, starting it again" >> "$box/keeper.log"
  sleep 1
done
