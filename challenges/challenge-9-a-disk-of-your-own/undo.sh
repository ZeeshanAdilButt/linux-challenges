#!/usr/bin/env bash
# undo.sh, challenge 9: switch off everything the part scripts switched on, in a safe order.
#   1. swapoff the swap areas in sandbox/c9 (the swap file, and the swap partition of disk1.img)
#   2. umount every mount under sandbox/c9/mnt, deepest first
#   3. vgchange -an lnx-c9-vg, so the logical volumes let go of their disks
#   4. losetup -d every loop device whose backing file is under sandbox/c9
# It touches nothing else, and it prints each step and why it needs sudo before it runs it.
# It removes no file. After it, remove the files with: bash toolkit/cleanup.sh 9
#
#   bash challenges/challenge-9-a-disk-of-your-own/undo.sh
set -euo pipefail
source "$(cd "$(dirname "$0")" && pwd)/lib.sh"
need_linux

# 1. Swap. /proc/swaps lists every active swap area; anyone may read it.
disk="$(loop_of "$box/disk1.img" || true)"
while read -r name _; do
  if [[ "$name" == "$box/"* || ( -n "$disk" && "$name" == "${disk}p"* ) ]]; then
    as_root "swapoff needs root to stop using $name as swap." "sudo swapon $name" swapoff "$name"
  fi
done < <(tail -n +2 /proc/swaps)

# 2. Mounts under sandbox/c9/mnt, deepest first, so a mount inside a mount goes first.
while read -r target; do
  [[ -n "$target" ]] || continue
  as_root "umount needs root to unmount $target." "run the part script again" umount "$target"
done < <(findmnt -rn -o TARGET | grep "^$mnt/" | sort -r || true)

# 3. The volume group. While its logical volumes are active they hold the loop devices.
if compgen -G "/dev/mapper/lnx--c9--vg-*" > /dev/null; then
  as_root "vgchange needs root to switch off the logical volumes of $vg." "sudo vgchange -ay $vg" vgchange -an "$vg"
fi

# 4. Loop devices whose backing file is under sandbox/c9 (found in /sys, never by number).
for f in /sys/block/loop*/loop/backing_file; do
  [[ -r "$f" ]] || continue
  file="$(cat "$f")"
  [[ "$file" == "$box/"* ]] || continue
  name="${f#/sys/block/}"
  dev="/dev/${name%%/*}"
  as_root "losetup needs root to detach $dev from ${file#"$root"/}." "run the part script again" losetup -d "$dev"
done

echo "challenge 9: everything is switched off. Remove the files with: bash toolkit/cleanup.sh 9"
