#!/usr/bin/env bash
# setup.sh, challenge 21: check that this machine can run the challenge, and save what it found
# in sandbox/c21/setup.txt. It changes nothing outside sandbox/c21 and needs no sudo.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(git -C "$here" rev-parse --show-toplevel)"
box="$root/sandbox/c21"
fail() { echo "FAIL: $*" >&2; exit 1; }

[[ "$(uname -s)" == Linux ]] || fail "this challenge needs Linux: WSL2 or a Linux virtual machine (chapter 2.2). macOS has no cgroups."
[[ "$(stat -fc %T /sys/fs/cgroup 2>/dev/null)" == cgroup2fs ]] || fail "/sys/fs/cgroup is not cgroup v2. Ubuntu 24.04 uses v2; on WSL2, turn on systemd (chapter 2.2)."
echo "ok: cgroup v2 at /sys/fs/cgroup"
for c in memory pids; do
  grep -qw "$c" /sys/fs/cgroup/cgroup.subtree_control || fail "the $c controller is not handed to new groups. Turn it on with: echo +$c | sudo tee /sys/fs/cgroup/cgroup.subtree_control (it lasts until the next boot)."
done
echo "ok: the memory and pids controllers reach new groups"
command -v node >/dev/null || fail "node is missing (chapter 2.5)."
echo "ok: node $(node --version)"
command -v sudo >/dev/null || fail "sudo is missing; parts 1 to 4 write into /sys/fs/cgroup, which belongs to root."
if [[ -d /sys/fs/cgroup/lnx-c21-report ]]; then
  echo "note: /sys/fs/cgroup/lnx-c21-report is left from an earlier run. Remove it with: bash challenges/challenge-21-cgroups/undo.sh"
else
  echo "ok: no lnx-c21-report left from an earlier run"
fi
mkdir -p "$box"
{
  echo "kernel=$(uname -r)"
  echo "controllers=$(cat /sys/fs/cgroup/cgroup.subtree_control)"
  echo "swap_kb=$(awk '/^SwapTotal:/ {print $2}' /proc/meminfo)"
  echo "my_cgroup=$(cut -d: -f3 /proc/self/cgroup)"
} > "$box/setup.txt"
echo "saved: sandbox/c21/setup.txt"
