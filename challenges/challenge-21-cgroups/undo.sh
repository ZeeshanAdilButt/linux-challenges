#!/usr/bin/env bash
# undo.sh, challenge 21: remove the cgroup lnx-c21-report, and nothing else.
# A process still inside is moved back to the top group, /sys/fs/cgroup, not stopped.
# Then run: bash toolkit/cleanup.sh 21, which removes sandbox/c21.
set -euo pipefail
group=/sys/fs/cgroup/lnx-c21-report
if [[ ! -d "$group" ]]; then
  echo "nothing to undo: $group does not exist"
  exit 0
fi
for pid in $(cat "$group/cgroup.procs"); do
  echo "moving PID $pid ($(ps -o comm= -p "$pid" || echo gone)) back to /sys/fs/cgroup (sudo)"
  echo "$pid" | sudo tee /sys/fs/cgroup/cgroup.procs >/dev/null || true
done
echo "removing $group (sudo rmdir)"
sudo rmdir "$group"
echo "challenge 21: undone"
