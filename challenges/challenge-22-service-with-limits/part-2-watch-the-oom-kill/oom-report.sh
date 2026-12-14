#!/usr/bin/env bash
# oom-report.sh, challenge 22 part 2: say how the last big order ended, from systemd's own
# record, and save it in sandbox/c22/p2/report.txt. It only reads; it changes nothing.
# Run it a few seconds after big-order.sh.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(git -C "$here" rev-parse --show-toplevel)"
unit=lnx-c22-oven.service
out="$root/sandbox/c22/p2"
mkdir -p "$out"

show() { systemctl --user show -p "$1" --value "$unit"; }

{
  echo "active=$(show ActiveState)"
  echo "main_pid=$(show MainPID)"
  echo "memory_max=$(show MemoryMax)"
  # TODO: nrestarts=, how many times systemd restarted the unit by itself (systemctl show -p NRestarts)
  # TODO: oom_lines=, how many lines of the unit's journal say oom-kill (journalctl --user -u, grep -c)
} | tee "$out/report.txt"
echo "saved: sandbox/c22/p2/report.txt"
