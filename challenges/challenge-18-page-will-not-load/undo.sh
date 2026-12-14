#!/usr/bin/env bash
# Undo setup.sh of challenge 18: stop the processes inside lnx-c18-web by their PIDs, then delete
# the namespace. That also deletes the veth pair and every firewall rule inside the namespace.
# Your own machine's firewall rules and /etc/hosts are never touched.
# Usage: bash challenges/challenge-18-page-will-not-load/undo.sh
set -euo pipefail
NS=lnx-c18-web
HOST_IF=lnx-c18-veth0
step() { printf '+ %s\n' "$*"; "$@"; }

if [[ "$(uname -s)" != Linux ]]; then
  echo "Nothing to undo: setup.sh only runs on Linux."
  exit 0
fi
if ! ip netns list 2> /dev/null | grep -qw "$NS"; then
  echo "$NS does not exist: nothing to stop."
else
  for pid in $(sudo ip netns pids "$NS" || true); do
    # A process may have ended since it was listed; a missing PID is fine.
    step sudo kill "$pid" || true
  done
  sleep 0.5
  step sudo ip netns delete "$NS"
fi
if ip link show "$HOST_IF" > /dev/null 2>&1; then
  # Deleting the namespace removes the veth pair a moment later, so it may be gone by now.
  step sudo ip link delete "$HOST_IF" || true
fi
echo "challenge 18: undone"
