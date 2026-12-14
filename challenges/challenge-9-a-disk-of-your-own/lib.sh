#!/usr/bin/env bash
# lib.sh, challenge 9: names and helpers the part scripts share. You do not need to change it.
# The part scripts load it with: source "$root/challenges/challenge-9-a-disk-of-your-own/lib.sh"
#
# Everything challenge 9 makes lives in sandbox/c9 of your repository:
#   sandbox/c9/disk1.img          part 1: the disk, 512 MiB, attached to a loop device
#   sandbox/c9/pv1.img, pv2.img   part 2: two more disks, 512 MiB each, for LVM
#   sandbox/c9/pv3.img            part 2: a 64 MiB disk that joins the pool and is taken out again
#   sandbox/c9/swapfile           part 3: a 64 MiB swap file
#   sandbox/c9/fstab              part 3: your fstab lines, in a copy, never /etc/fstab
#   sandbox/c9/mnt/ext4, vfat, lvm  the mount points
# The volume group is called lnx-c9-vg. Loop devices are found by their backing file, never by number.

here_lib="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(git -C "$here_lib" rev-parse --show-toplevel)"
box="$root/sandbox/c9"
mnt="$box/mnt"
vg=lnx-c9-vg
undo_all="bash challenges/challenge-9-a-disk-of-your-own/undo.sh"

fail() { echo "$(basename "$0"): $*" >&2; exit 1; }

need_linux() {
  [[ "$(uname -s)" == Linux ]] \
    || fail "needs Linux with root: use WSL2 or a virtual machine (chapter 12.7). On a Mac, read the recorded run."
}

# as_root WHY UNDO COMMAND...: say why the step needs root and how to undo it, then run it with sudo.
# The two lines go to stderr, so that a caller can still capture what the command prints.
as_root() {
  local why=$1 undo=$2
  shift 2
  echo "sudo: $why" >&2
  echo "      Undo: $undo" >&2
  sudo "$@"
}

# loop_of FILE: print the loop device whose backing file is FILE, or nothing.
# It reads /sys/block/loop*/loop/backing_file, which anyone may read, so it needs no root.
loop_of() {
  local want f name
  want="$(realpath "$1")"
  for f in /sys/block/loop*/loop/backing_file; do
    [[ -r "$f" ]] || continue
    if [[ "$(cat "$f")" == "$want" ]]; then
      name="${f#/sys/block/}"
      echo "/dev/${name%%/*}"
      return 0
    fi
  done
}

# attach FILE: print the loop device for FILE, attaching FILE to the first free one if needed.
# --partscan asks the kernel to read the partition table, so loopNp1, loopNp2 appear.
attach() {
  local dev
  dev="$(loop_of "$1")"
  if [[ -z "$dev" ]]; then
    dev="$(as_root "losetup needs root to attach $(basename "$1") to a loop device." "$undo_all" \
      losetup --find --show --partscan "$1")"
  fi
  [[ -b "$dev" ]] || fail "no loop device for $1. Check that the loop module is there: ls /dev/loop-control"
  echo "$dev"
}

# settle: wait until udev has made the device files and read their labels and UUIDs.
settle() {
  if command -v udevadm > /dev/null; then udevadm settle 2> /dev/null || true; fi
  sleep 1
}

# lvm_read COMMAND...: run an LVM report command (pvs, vgs, lvs) as root, quietly.
# LVM reads its metadata from the disks themselves, and only root may read a disk.
# It changes nothing, so it prints no undo line.
lvm_read() {
  sudo "$@" 2> /dev/null
}
