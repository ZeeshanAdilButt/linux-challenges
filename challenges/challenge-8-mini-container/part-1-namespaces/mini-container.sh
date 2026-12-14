#!/usr/bin/env bash
# mini-container.sh, challenge 8 part 1: a box with its own PID, UTS and mount namespaces.
#
#   ./mini-container.sh          start the box, run probe.sh inside it, and save what it saw
#   ./mini-container.sh shell    start the box with a shell inside instead (type exit to leave)
#
# Run it as yourself, without sudo in front. It asks for sudo once, and says why first.
# The file has two halves. The outside half runs as you. The inside half runs as root, in the
# new namespaces, when the outside half starts this same file again with --inside.
set -euo pipefail

name=lnx-c8-box

# ---- The inside half: root, in the new namespaces ----
inside() {
  local host_uts=$1
  shift
  # Safety: never rename your real machine. Set the hostname only in a UTS namespace of our own.
  if [[ "$(readlink /proc/self/ns/uts)" == "$host_uts" ]]; then
    echo "mini-container.sh: refusing to set the hostname, because the box shares your machine's UTS namespace ($host_uts). Add --uts to the flags." >&2
    exit 3
  fi
  hostname "$name"
  exec "$@"
}
if [[ "${1:-}" == "--inside" ]]; then
  shift
  inside "$@"
fi

# ---- The outside half: you ----
here="$(cd "$(dirname "$0")" && pwd)"
self="$here/$(basename "$0")"
root="$(git -C "$here" rev-parse --show-toplevel)"
probe="$root/challenges/challenge-8-mini-container/probe.sh"
out="$root/sandbox/c8/p1"
mode="${1:-probe}"

# The flags for unshare: a new PID namespace, with --fork so that the program becomes its
# first process; a new mount namespace; a new UTS namespace (the hostname); and a fresh /proc
# that shows only the new PID namespace.
flags=(--fork)   # TODO: add four flags: a new PID namespace, a new mount namespace, a new UTS namespace, and a fresh /proc. Read: unshare --help

mkdir -p "$out"
host_uts="$(readlink /proc/self/ns/uts)"
echo "sudo: unshare needs root to make new PID, mount and UTS namespaces."
echo "      Nothing to undo: the namespaces end when the last process in the box ends."
if [[ "$mode" == shell ]]; then
  sudo unshare "${flags[@]}" -- bash "$self" --inside "$host_uts" bash
  exit 0
fi
sh "$probe" > "$out/host.txt"
sudo unshare "${flags[@]}" -- bash "$self" --inside "$host_uts" sh "$probe" | tee "$out/box.txt"
echo "saved: sandbox/c8/p1/box.txt (inside the box) and sandbox/c8/p1/host.txt (outside, as you)"
