#!/usr/bin/env bash
# cap-workers.sh, challenge 21 part 3: hold lnx-c21-report to 20 processes, run the oven
# workers inside it, and save how many the kernel refused in sandbox/c21/p3/workers.txt.
# Run it as yourself. The workers run as you; the limit and the move need sudo.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(git -C "$here" rev-parse --show-toplevel)"
group=/sys/fs/cgroup/lnx-c21-report
workers="$root/challenges/challenge-21-cgroups/lnx-c21-workers.mjs"
out="$root/sandbox/c21/p3"

max=20   # processes and threads together

if [[ ! -f "$group/pids.max" ]]; then
  echo "cap-workers.sh: there is no $group with a pids.max. Run part 1 first, and setup.sh to check the pids controller." >&2
  exit 2
fi
mkdir -p "$out"
echo "sudo: writing pids.max and cgroup.procs of $group needs root."
sudo -v
# TODO: write $max into pids.max of the group, with sudo tee (chapter 15.3)

# The workers wait 2 s before they start, so there is time to move them.
node "$workers" > "$out/workers.log" 2>&1 &
pid=$!
echo "$pid" | sudo tee "$group/cgroup.procs" >/dev/null
set +e
wait "$pid"
code=$?
set -e
line=$(grep '^started ' "$out/workers.log" || true)
cat "$out/workers.log"
{
  echo "exit_code=$code"
  echo "workers_cgroup=$(sed -n 's/^oven-workers runs in the cgroup //p' "$out/workers.log")"
  echo "pids_max=$(cat "$group/pids.max")"
  echo "started=$(echo "$line" | awk '{print $2}')"
  echo "refused=$(echo "$line" | awk '{print ($4 == "none") ? 0 : $4}')"
  echo "pids_events_max=$(awk '$1 == "max" {print $2}' "$group/pids.events")"
} | tee "$out/workers.txt"
echo "saved: sandbox/c21/p3/workers.txt"
