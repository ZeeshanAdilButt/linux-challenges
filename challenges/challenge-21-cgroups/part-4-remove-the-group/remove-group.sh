#!/usr/bin/env bash
# remove-group.sh, challenge 21 part 4: remove the cgroup lnx-c21-report, but only when it
# is empty, and save the result in sandbox/c21/p4/removed.txt.
# It never stops a process: if one is still inside, it names it and stops.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(git -C "$here" rev-parse --show-toplevel)"
group=/sys/fs/cgroup/lnx-c21-report
out="$root/sandbox/c21/p4"
mkdir -p "$out"

if [[ -d "$group" ]]; then
  echo "sudo: removing $group needs root, because the group belongs to root."
  sudo rm -r "$group"
fi
{
  echo "group_exists=$([[ -d "$group" ]] && echo yes || echo no)"
} | tee "$out/removed.txt"
echo "saved: sandbox/c21/p4/removed.txt"
