#!/usr/bin/env bash
# run-job.sh, challenge 21 part 2: start the report job, move it into lnx-c21-report by its
# PID, wait for it to end, and save how it ended in sandbox/c21/p2/run.txt.
# Run it as yourself. The job runs as you; only the move into the group needs sudo.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(git -C "$here" rev-parse --show-toplevel)"
group=/sys/fs/cgroup/lnx-c21-report
hog="$root/challenges/challenge-21-cgroups/lnx-c21-hog.mjs"
out="$root/sandbox/c21/p2"

if [[ ! -f "$group/memory.max" ]]; then
  echo "run-job.sh: there is no $group. Run part 1 first." >&2
  exit 2
fi
mkdir -p "$out"
rm -f "$root/sandbox/c21/hog-finished"
before=$(awk '$1 == "oom_kill" {print $2}' "$group/memory.events")
echo "sudo: writing into $group/cgroup.procs needs root, because the group belongs to root."
sudo -v

# The job waits 2 s before it grows, so there is time to move it.
node "$hog" > "$out/hog.log" 2>&1 &
pid=$!
# TODO: move the job into the group by its PID, as in chapter 15.3: write $pid into cgroup.procs of the group, with sudo tee

set +e
wait "$pid"
code=$?
set -e
after=$(awk '$1 == "oom_kill" {print $2}' "$group/memory.events")
tail -n 3 "$out/hog.log"
{
  echo "pid=$pid"
  echo "exit_code=$code"
  echo "hog_cgroup=$(sed -n 's/^report-hog runs in the cgroup //p' "$out/hog.log")"
  echo "last_mib=$(grep -o 'holding [0-9]*' "$out/hog.log" | tail -n 1 | cut -d' ' -f2)"
  echo "finished_alone=$([[ -f "$root/sandbox/c21/hog-finished" ]] && echo yes || echo no)"
  echo "memory_max=$(cat "$group/memory.max")"
  echo "oom_kill_before=$before"
  echo "oom_kill_after=$after"
} | tee "$out/run.txt"
echo "memory.events of the group:"
cat "$group/memory.events"
echo "saved: sandbox/c21/p2/run.txt"
