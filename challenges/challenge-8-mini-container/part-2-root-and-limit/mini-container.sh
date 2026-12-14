#!/usr/bin/env bash
# mini-container.sh, challenge 8 part 2: the box from part 1, now with an Alpine root of its
# own (pivot_root) and a cgroup that limits its memory to 64 MiB.
#
#   ./mini-container.sh          start the box, run probe.sh inside it, and save what it saw
#   ./mini-container.sh shell    start the box with Alpine's shell inside instead (type exit to leave)
#
# Run it as yourself, without sudo in front. It asks for sudo where it needs root, and says why.
# Run ./fetch-rootfs.sh first: the box needs sandbox/c8/rootfs.
set -euo pipefail

name=lnx-c8-box

# ---- The inside half: root, in the new namespaces ----
inside() {
  local host_uts=$1 rootfs=$2 cg=$3
  shift 3
  # Safety: never rename your real machine. Set the hostname only in a UTS namespace of our own.
  if [[ "$(readlink /proc/self/ns/uts)" == "$host_uts" ]]; then
    echo "mini-container.sh: refusing to set the hostname, because the box shares your machine's UTS namespace ($host_uts). Add --uts to the flags." >&2
    exit 3
  fi
  hostname "$name"
  # pivot_root needs the new root to be a mount point, so mount the folder onto itself.
  mount --bind "$rootfs" "$rootfs"
  # Show the box its own cgroup folder at /sys/fs/cgroup, read-only: it may read its limit, not change it.
  mount -o bind,ro "$cg" "$rootfs/sys/fs/cgroup"
  # A small /dev and /tmp in memory, so nothing the box writes there lands in sandbox/c8 owned by root.
  mount -t tmpfs -o size=64k,mode=755 lnx-c8-dev "$rootfs/dev"
  touch "$rootfs/dev/null"
  mount --bind /dev/null "$rootfs/dev/null"
  mount -t tmpfs -o size=8m lnx-c8-tmp "$rootfs/tmp"
  # Swap the roots: Alpine becomes /, and your machine's root moves to /old-root.
  cd "$rootfs"
  pivot_root . old-root
  cd /
  hash -r   # forget where programs were found: from here on, every program is Alpine's
  mount -t proc proc /proc
  # TODO: your machine's root is still reachable at /old-root. Detach it (a lazy unmount).
  export HOME=/tmp
  exec "$@"
}
if [[ "${1:-}" == "--inside" ]]; then
  shift
  inside "$@"
fi

# ---- The outside half: you ----
fail() { echo "mini-container.sh: $*" >&2; exit 1; }
here="$(cd "$(dirname "$0")" && pwd)"
self="$here/$(basename "$0")"
root="$(git -C "$here" rev-parse --show-toplevel)"
probe="$root/challenges/challenge-8-mini-container/probe.sh"
rootfs="$root/sandbox/c8/rootfs"
out="$root/sandbox/c8/p2"
cg="/sys/fs/cgroup/$name"
mode="${1:-probe}"
flags=(--pid --fork --mount --uts --mount-proc)

# Make the cgroup and write the limit. 64 MiB is 64 x 1024 x 1024 = 67108864 bytes.
make_cgroup() {
  [[ -f /sys/fs/cgroup/cgroup.controllers ]] \
    || fail "/sys/fs/cgroup is not cgroup v2 on this machine. Chapter 15.3 says how to check."
  grep -qw memory /sys/fs/cgroup/cgroup.subtree_control \
    || fail "the memory controller is not on for /sys/fs/cgroup. Turn it on with: echo +memory | sudo tee /sys/fs/cgroup/cgroup.subtree_control (it lasts until the next restart)"
  # TODO: make the cgroup $cg with sudo mkdir, and write the 64 MiB limit into its memory.max
  # with sudo tee (and 0 into memory.swap.max, if that file exists). Print why sudo is needed
  # and how to undo it before you do, like the other sudo steps in this file.
  :
}

# Run a command as root inside the cgroup: a root shell writes its own PID ($$) into
# cgroup.procs, then exec replaces that shell with the command, which keeps the PID and the cgroup.
in_cgroup() {
  local group=$1
  shift
  sudo sh -c 'echo $$ > "$1/cgroup.procs" && shift && exec "$@"' sh "$group" "$@"
}

[[ -f "$rootfs/etc/alpine-release" ]] || fail "there is no Alpine root in sandbox/c8/rootfs yet. Run ./fetch-rootfs.sh first."
# Folders the inside half needs, made as you so that they stay yours.
mkdir -p "$out" "$rootfs/old-root" "$rootfs/sys/fs/cgroup" "$rootfs/dev" "$rootfs/tmp"
cp "$probe" "$rootfs/probe.sh"
make_cgroup
[[ -d "$cg" ]] || fail "the cgroup $cg does not exist. Write make_cgroup first."
host_uts="$(readlink /proc/self/ns/uts)"
echo "sudo: unshare needs root to make new PID, mount and UTS namespaces, and to mount the new root."
echo "      Nothing to undo: the namespaces and their mounts end when the last process in the box ends."
if [[ "$mode" == shell ]]; then
  in_cgroup "$cg" unshare "${flags[@]}" -- bash "$self" --inside "$host_uts" "$rootfs" "$cg" /bin/sh
  exit 0
fi
sh "$probe" > "$out/host.txt"
in_cgroup "$cg" unshare "${flags[@]}" -- bash "$self" --inside "$host_uts" "$rootfs" "$cg" /bin/sh /probe.sh | tee "$out/box.txt"
{
  echo "cgroup_memory_max=$(cat "$cg/memory.max")"
  echo "cgroup_oom_kill=$(awk '$1 == "oom_kill" { print $2 }' "$cg/memory.events")"
} >> "$out/host.txt"
echo "saved: sandbox/c8/p2/box.txt (inside the box) and sandbox/c8/p2/host.txt (outside, as you)"
