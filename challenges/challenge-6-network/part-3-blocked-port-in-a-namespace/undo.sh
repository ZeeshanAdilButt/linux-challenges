#!/usr/bin/env bash
# Undo setup-ns.sh: stop the processes inside lnx-c6-ns by their PIDs, then delete the namespace.
# Deleting the namespace also deletes the veth pair and every firewall rule inside it.
# Your own machine's firewall rules are never touched.
# Usage: bash challenges/challenge-6-network/part-3-blocked-port-in-a-namespace/undo.sh
set -euo pipefail
NS=lnx-c6-ns
HOST_IF=lnx-c6-veth0
step() { printf '+ %s\n' "$*"; "$@"; }

if ! ip netns list 2>/dev/null | grep -qw "$NS"; then
  echo "$NS does not exist: nothing to undo."
else
  for pid in $(sudo ip netns pids "$NS" || true); do
    # A process may have ended since it was listed; a missing PID is fine.
    step sudo kill "$pid" || true
  done
  sleep 0.5
  step sudo ip netns delete "$NS"
fi
# The host end of the cable goes away with its peer. If a process kept the namespace alive, remove it by hand.
if ip link show "$HOST_IF" >/dev/null 2>&1; then
  # The namespace removes the cable a moment after it is deleted, so it may be gone by now.
  step sudo ip link delete "$HOST_IF" || true
fi
echo "challenge 6, part 3: undone"
