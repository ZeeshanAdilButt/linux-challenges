#!/usr/bin/env bash
# undo.sh, challenge 20: switch off everything the part scripts switched on, in a safe order.
#   1. umount sandbox/c20/mnt/shop-data
#   2. vgchange -an lnx-c20-vg, so the logical volume lets go of its disks
#   3. losetup -d every loop device whose backing file is under sandbox/c20
# /etc/fstab was never changed: the line lives in sandbox/c20/fstab. undo.sh removes no file.
# After it, remove the files with: bash toolkit/cleanup.sh 20
#
#   bash challenges/challenge-20-new-disk/undo.sh
set -euo pipefail
source "$(cd "$(dirname "$0")" && pwd)/lib.sh"
need_linux
if findmnt -rn --mountpoint "$mnt" > /dev/null; then
  as_root "umount needs root to unmount ${mnt#"$root"/}." "run part 2 again" umount "$mnt"
fi
if compgen -G "/dev/mapper/lnx--c20--vg-*" > /dev/null; then
  as_root "vgchange needs root to switch off the logical volumes of $vg." "sudo vgchange -ay $vg" vgchange -an "$vg"
fi
for f in /sys/block/loop*/loop/backing_file; do
  [[ -r "$f" ]] || continue
  file="$(cat "$f")"
  [[ "$file" == "$box/"* ]] || continue
  name="${f#/sys/block/}"
  as_root "losetup needs root to detach /dev/${name%%/*} from ${file#"$root"/}." "bash challenges/challenge-20-new-disk/setup.sh" losetup -d "/dev/${name%%/*}"
done
echo "challenge 20: everything is switched off. Remove the files with: bash toolkit/cleanup.sh 20"
echo "If you copied the fstab line into /etc/fstab yourself, take it out again with sudo nano /etc/fstab."
