#!/usr/bin/env bash
# start-box.sh, challenge 23 part 1: start box-init.sh in the background as PID 1 of its own
# PID namespace, with its own /proc and its own hostname, and save what it got in
# sandbox/c23/p1/start.txt. Run it as yourself; it asks for sudo once and says why first.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(git -C "$here" rev-parse --show-toplevel)"
box="$root/sandbox/c23"
out="$box/p1"
init="$root/challenges/challenge-23-namespaces/box-init.sh"

# The flags for unshare: a new PID namespace, with --fork so that box-init.sh becomes its first
# process; a fresh /proc in a new mount namespace; and a new UTS namespace for the hostname.
flags=(--fork)   # TODO: add three flags: a new PID namespace, a fresh /proc, and a new UTS namespace. Read: unshare --help

mkdir -p "$out"
if pgrep -f '^lnx-c23-box-init' >/dev/null; then
  echo "start-box.sh: a box is already running (PID $(pgrep -f '^lnx-c23-box-init' | head -1)). Stop it with undo.sh first." >&2
  exit 2
fi
host_uts="$(readlink /proc/self/ns/uts)"
echo "sudo: unshare needs root to make new PID, mount and UTS namespaces."
echo "      Undo: bash challenges/challenge-23-namespaces/undo.sh"
sudo -v
sudo unshare "${flags[@]}" bash "$init" "$host_uts" > "$out/unshare.log" 2>&1 &

pid=""
for _ in $(seq 25); do
  pid="$(pgrep -f '^lnx-c23-box-init' | head -n 1 || true)"
  [[ -n "$pid" ]] && break
  sleep 0.2
done
if [[ -z "$pid" ]]; then
  echo "start-box.sh: the box did not start. unshare said:" >&2
  cat "$out/unshare.log" >&2
  exit 3
fi
echo "$pid" > "$box/box.pid"
{
  echo "box_pid=$pid"
  echo "nspid=$(awk '/^NSpid:/ {print $NF}' "/proc/$pid/status")"
  echo "host_hostname=$(hostname)"
  echo "box_hostname=$(sudo nsenter -t "$pid" -u hostname)"
  for t in pid uts mnt net; do
    echo "box_${t}_ns=$(sudo readlink "/proc/$pid/ns/$t")"
    echo "host_${t}_ns=$(readlink "/proc/self/ns/$t")"
  done
} | tee "$out/start.txt"
echo "saved: sandbox/c23/p1/start.txt; the box runs in the background, PID $pid"
