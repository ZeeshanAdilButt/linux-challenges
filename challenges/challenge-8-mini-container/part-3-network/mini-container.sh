#!/usr/bin/env bash
# mini-container.sh, challenge 8 part 3: the box from part 2, now with a network of its own:
# a network namespace, lnx-c8-ns, joined to your machine by a veth pair.
#
#   your machine  lnx-c8-host 10.88.0.1/24  <--- veth pair --->  lnx-c8-box 10.88.0.2/24  the box
#
#   ./mini-container.sh          start the box, run probe.sh inside it, and save what it saw
#   ./mini-container.sh shell    start the box with Alpine's shell inside instead (type exit to leave)
#
# Run it as yourself, without sudo in front. It asks for sudo where it needs root, and says why.
# The box needs sandbox/c8/rootfs: run ../part-2-root-and-limit/fetch-rootfs.sh first if it is missing.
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
  # Detach your machine's root from the box. After this, none of your files can be reached.
  umount -l /old-root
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
out="$root/sandbox/c8/p3"
cg="/sys/fs/cgroup/$name"
ns=lnx-c8-ns
host_end=lnx-c8-host
box_end=lnx-c8-box
mode="${1:-probe}"
flags=(--pid --fork --mount --uts --mount-proc)

# Make the cgroup and write the limit. 64 MiB is 64 x 1024 x 1024 = 67108864 bytes.
make_cgroup() {
  [[ -f /sys/fs/cgroup/cgroup.controllers ]] \
    || fail "/sys/fs/cgroup is not cgroup v2 on this machine. Chapter 15.3 says how to check."
  grep -qw memory /sys/fs/cgroup/cgroup.subtree_control \
    || fail "the memory controller is not on for /sys/fs/cgroup. Turn it on with: echo +memory | sudo tee /sys/fs/cgroup/cgroup.subtree_control (it lasts until the next restart)"
  echo "sudo: making the cgroup $cg needs root, because /sys/fs/cgroup belongs to root."
  echo "      Undo: sudo rmdir $cg (when no process is in it), or bash toolkit/cleanup.sh 8"
  sudo mkdir -p "$cg"
  echo 67108864 | sudo tee "$cg/memory.max" > /dev/null
  # No swap for the box either, so 64 MiB really is the most it can hold.
  if [[ -f "$cg/memory.swap.max" ]]; then echo 0 | sudo tee "$cg/memory.swap.max" > /dev/null; fi
}

# Run a command as root inside the cgroup: a root shell writes its own PID ($$) into
# cgroup.procs, then exec replaces that shell with the command, which keeps the PID and the cgroup.
in_cgroup() {
  local group=$1
  shift
  sudo sh -c 'echo $$ > "$1/cgroup.procs" && shift && exec "$@"' sh "$group" "$@"
}

# Make the network namespace and the veth pair, give each end an address, and switch them on.
# Each step checks first, so a second run changes nothing that is already there.
net_up() {
  echo "sudo: a network namespace and a veth pair need root."
  echo "      Undo: sudo ip netns delete $ns, or bash toolkit/cleanup.sh 8. The veth devices in it go with it."
  [[ -e "/run/netns/$ns" ]] || sudo ip netns add "$ns"
  # TODO: make the veth pair $host_end and $box_end (only if $host_end does not exist yet),
  # move $box_end into $ns, give $host_end 10.88.0.1/24 and $box_end 10.88.0.2/24 with
  # ip addr replace, and switch both ends up. The box end is configured inside $ns with
  # sudo ip netns exec "$ns" ip ...
  sudo ip netns exec "$ns" ip link set lo up
}

[[ -f "$rootfs/etc/alpine-release" ]] || fail "there is no Alpine root in sandbox/c8/rootfs yet. Run ../part-2-root-and-limit/fetch-rootfs.sh first."
# Folders the inside half needs, made as you so that they stay yours.
mkdir -p "$out" "$rootfs/old-root" "$rootfs/sys/fs/cgroup" "$rootfs/dev" "$rootfs/tmp"
cp "$probe" "$rootfs/probe.sh"
make_cgroup
[[ -d "$cg" ]] || fail "the cgroup $cg does not exist. Write make_cgroup first."
net_up
host_uts="$(readlink /proc/self/ns/uts)"
echo "sudo: unshare needs root to make new PID, mount and UTS namespaces, and to mount the new root."
echo "      nsenter --net joins the box to $ns, and changes nothing else."
echo "      Nothing to undo: the namespaces and their mounts end when the last process in the box ends."
if [[ "$mode" == shell ]]; then
  in_cgroup "$cg" nsenter --net="/run/netns/$ns" unshare "${flags[@]}" -- bash "$self" --inside "$host_uts" "$rootfs" "$cg" /bin/sh
  exit 0
fi
sh "$probe" > "$out/host.txt"
in_cgroup "$cg" nsenter --net="/run/netns/$ns" unshare "${flags[@]}" -- bash "$self" --inside "$host_uts" "$rootfs" "$cg" /bin/sh /probe.sh | tee "$out/box.txt"
{
  echo "cgroup_memory_max=$(cat "$cg/memory.max")"
  echo "cgroup_oom_kill=$(awk '$1 == "oom_kill" { print $2 }' "$cg/memory.events")"
} >> "$out/host.txt"
# And the other way: from your machine to the box.
ping -c 3 10.88.0.2 | tee "$out/host-ping.txt"
echo "saved: sandbox/c8/p3/box.txt (inside the box), host.txt and host-ping.txt (outside, as you)"
