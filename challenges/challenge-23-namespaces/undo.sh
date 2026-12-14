#!/usr/bin/env bash
# undo.sh, challenge 23: stop the box lnx-c23-box-init, remove the network namespace
# lnx-c23-ns and the link lnx-c23-host, and nothing else. Each step needs sudo and says so.
# Then run: bash toolkit/cleanup.sh 23, which removes sandbox/c23.
set -euo pipefail
for pid in $(pgrep -f '^lnx-c23-box-init' || true); do
  echo "stopping the box, PID $pid, and with it its PID namespace (sudo kill)"
  sudo kill "$pid" || true
done
if ip netns list 2>/dev/null | grep -qw lnx-c23-ns; then
  echo "removing the network namespace lnx-c23-ns, with the veth end inside it (sudo)"
  sudo ip netns delete lnx-c23-ns
fi
if ip link show lnx-c23-host >/dev/null 2>&1; then
  echo "removing the link lnx-c23-host (sudo)"
  # The namespace removes the cable a moment after it is deleted, so it may be gone by now.
  sudo ip link delete lnx-c23-host || true
fi
echo "challenge 23: undone"
