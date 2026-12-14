#!/usr/bin/env bash
# write-fstab.sh, challenge 9 part 3: write fstab lines for everything challenge 9 made, to a copy.
# It writes sandbox/c9/fstab, never /etc/fstab. Check the copy with:
#   findmnt --verify --verbose --tab-file sandbox/c9/fstab
# and prove it with: sudo mount -a -T sandbox/c9/fstab and sudo swapon -a -T sandbox/c9/fstab
#
#   ./write-fstab.sh
#
# Run it as yourself after parts 1 and 2 and make-swap.sh. It reads UUIDs with sudo blkid.
# Each line has six fields: what, where, type, options, dump, pass (fstab(5)).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
source "$(git -C "$here" rev-parse --show-toplevel)/challenges/challenge-9-a-disk-of-your-own/lib.sh"
need_linux

fstab="$box/fstab"
disk="$(loop_of "$box/disk1.img")"
[[ -n "$disk" ]] || fail "disk1.img is not attached to a loop device. Run part 1's ./make-disk.sh first."
[[ -e "/dev/$vg/data" ]] || fail "there is no /dev/$vg/data. Run part 2's ./make-lvm.sh first."

uuid_of() {
  as_root "blkid needs root to read the UUID on $1." "nothing: it only reads" blkid -s UUID -o value "$1"
}
ext4_uuid="$(uuid_of "${disk}p1")"
lv_uuid="$(uuid_of "/dev/$vg/data")"
swap_uuid="$(uuid_of "${disk}p3")"
[[ -n "$ext4_uuid" && -n "$lv_uuid" && -n "$swap_uuid" ]] || fail "blkid found no UUID. Run part 1, part 2 and make-swap.sh first."

# TODO 1: a device name such as /dev/loop0p1 can be a different disk after the next boot.
# Use UUID=$ext4_uuid instead.
# TODO 2: these disks are loop devices, and nobody attaches them after a reboot. Add the option
# that lets the boot go on without them to every line.
# TODO 3: add the line for the logical volume (UUID=$lv_uuid on $mnt/lvm, ext4) and the two swap
# lines: the file $box/swapfile, and the partition UUID=$swap_uuid. Swap has no mount point.
{
  echo "# fstab lines for challenge 9, a copy. Fields: what  where  type  options  dump  pass"
  echo "${disk}p1 $mnt/ext4 ext4 defaults 0 2"
  echo "LABEL=C9VFAT $mnt/vfat vfat defaults,uid=$(id -u),gid=$(id -g) 0 0"
} > "$fstab"

echo "wrote ${fstab#"$root"/}:"
cat "$fstab"
