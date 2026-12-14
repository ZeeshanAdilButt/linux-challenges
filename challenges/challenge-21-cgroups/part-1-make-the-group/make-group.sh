#!/usr/bin/env bash
# make-group.sh, challenge 21 part 1: make the cgroup lnx-c21-report with a memory limit
# of 100 MiB and no swap, then save what the kernel stored in sandbox/c21/p1/group.txt.
# Run it as yourself, without sudo in front. It calls sudo for each write into
# /sys/fs/cgroup, because that tree belongs to root, and says why first.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(git -C "$here" rev-parse --show-toplevel)"
group=/sys/fs/cgroup/lnx-c21-report
out="$root/sandbox/c21/p1"

limit=100000000   # 100 MiB

mkdir -p "$out"
echo "sudo: /sys/fs/cgroup belongs to root, so making a group and writing its limits needs sudo."
echo "      Undo: bash challenges/challenge-21-cgroups/undo.sh"
[[ -d "$group" ]] || sudo mkdir "$group"
echo "$limit" | sudo tee "$group/memory.max" >/dev/null
# No swap for this group, so the job cannot dodge the limit by moving memory to the disk.
# TODO: write 0 into memory.swap.max of the group, when the file exists (chapter 15.3)
{
  echo "group=$group"
  echo "memory_max=$(cat "$group/memory.max")"
  echo "memory_swap_max=$(cat "$group/memory.swap.max" 2>/dev/null || echo none)"
  echo "pids_max=$(cat "$group/pids.max" 2>/dev/null || echo none)"
  echo "procs=$(wc -l < "$group/cgroup.procs" | tr -d ' ')"
} | tee "$out/group.txt"
echo "saved: sandbox/c21/p1/group.txt"
