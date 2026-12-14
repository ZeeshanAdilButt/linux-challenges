#!/usr/bin/env bash
# lib.sh, challenge 20: names and helpers the part scripts share. You do not need to change it.
# The part scripts load it with: source "$here/../lib.sh"
#
# Everything challenge 20 makes lives in sandbox/c20 of your repository:
#   sandbox/c20/disk-b.img, disk-c.img   the two new disks, 512 MiB each, attached to loop devices
#   sandbox/c20/uploads                  the 10 photos to move onto the new disk
#   sandbox/c20/mnt/shop-data            the mount point
#   sandbox/c20/fstab                    your fstab line, in a copy, never /etc/fstab
#   sandbox/c20/fstab.bak                part 4: the copy you keep before you change the fstab
#   sandbox/c20/evidence/p1.env ...      what each part script saw at its end; the tests read these
# The volume group is lnx-c20-vg and the logical volume data. Loop devices are found by their
# backing file, never by number.

here_lib="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here_lib/../.." && pwd)"
box="$root/sandbox/c20"
mnt="$box/mnt/shop-data"
vg=lnx-c20-vg
lv="/dev/$vg/data"
evidence="$box/evidence"
undo_all="bash challenges/challenge-20-new-disk/undo.sh"
# Part 4: the UUID of an old backup disk that was taken out. It matches no disk on purpose.
old_uuid=0b6d2f4e-91a3-4c57-8e2a-7f1c3d5b9a60

fail() { echo "$(basename "$0"): $*" >&2; exit 1; }

need_linux() {
  [[ "$(uname -s)" == Linux ]] \
    || fail "needs Linux with root: use WSL2 or a virtual machine (chapter 13.4). On a Mac, read the recorded run."
}

# as_root WHY UNDO COMMAND...: say why the step needs root and how to undo it, then run it with sudo.
as_root() {
  local why=$1 undo=$2
  shift 2
  echo "sudo: $why" >&2
  echo "      Undo: $undo" >&2
  sudo "$@"
}

# loop_of FILE: the loop device whose backing file is FILE, or nothing. Reads /sys, so no root.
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

# settle: wait until udev has made the device files and read their labels and UUIDs.
settle() {
  if command -v udevadm > /dev/null; then udevadm settle 2> /dev/null || true; fi
  sleep 1
}

# lvm_read COMMAND...: run an LVM report command (pvs, vgs, lvs) as root, quietly. It changes nothing.
lvm_read() {
  sudo "$@" 2> /dev/null
}
