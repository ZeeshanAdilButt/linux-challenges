#!/usr/bin/env bash
# setup.sh, challenge 22: install and start the user service lnx-c22-oven, run as you by your
# own systemd. It writes only ~/.config/systemd/user/lnx-c22-oven.service and sandbox/c22,
# and needs no sudo.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(git -C "$here" rev-parse --show-toplevel)"
box="$root/sandbox/c22"
unit_dir="$HOME/.config/systemd/user"
fail() { echo "FAIL: $*" >&2; exit 1; }

[[ "$(uname -s)" == Linux ]] || fail "this challenge needs Linux with systemd: WSL2 with systemd on, or a Linux virtual machine."
systemctl --user show-environment >/dev/null 2>&1 || fail "your user systemd does not answer. On WSL2, turn on systemd (chapter 2.2), then log in again."
echo "ok: your user systemd answers"
node_bin="$(command -v node)" || fail "node is missing (chapter 2.5)."
echo "ok: node $("$node_bin" --version) at $node_bin"
mine="/sys/fs/cgroup/user.slice/user-$(id -u).slice/user@$(id -u).service/cgroup.controllers"
for c in memory pids cpu; do
  if grep -qw "$c" "$mine" 2>/dev/null; then
    echo "ok: your user systemd may set $c limits"
  else
    echo "note: the $c controller is not handed to your user systemd ($mine), so its limit will show in systemctl show but not bite. Chapter 15.3, delegation."
  fi
done
mkdir -p "$unit_dir" "$box"
cat > "$unit_dir/lnx-c22-oven.service" <<UNIT
[Unit]
Description=Challenge 22 oven controller (lnx-c22)

[Service]
Type=exec
ExecStart=$node_bin $here/lnx-c22-oven.mjs
Restart=on-failure
RestartSec=2
# Without this, a machine with swap pushes the oven's memory out to swap at MemoryMax and never kills it.
MemorySwapMax=0
UNIT
systemctl --user daemon-reload
systemctl --user restart lnx-c22-oven.service
sleep 2
systemctl --user is-active --quiet lnx-c22-oven.service || fail "lnx-c22-oven did not start. Read: journalctl --user -u lnx-c22-oven -n 20"
echo "ok: lnx-c22-oven is active, main PID $(systemctl --user show -p MainPID --value lnx-c22-oven.service)"
echo "installed: $unit_dir/lnx-c22-oven.service. Undo: bash challenges/challenge-22-service-with-limits/undo.sh"
