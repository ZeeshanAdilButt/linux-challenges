#!/usr/bin/env bash
# grow.sh, challenge 20 part 3: the uploads will soon fill 300M. Add the second new disk, disk-c.img,
# to lnx-c20-vg and grow the volume data and its file system to 700M while it stays mounted.
# Run it as yourself, without sudo in front. It writes sandbox/c20/evidence/p3.env at the end.
#   bash challenges/challenge-20-new-disk/part-3-grow/grow.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
lib="$here/../lib.sh"; [[ -f "$lib" ]] || lib="$here/../../lib.sh"
source "$lib"
need_linux
findmnt -rn --mountpoint "$mnt" > /dev/null || fail "${mnt#"$root"/} is not mounted. Run part 2 first."
disk_c="$(loop_of "$box/disk-c.img")"
[[ -n "$disk_c" ]] || fail "disk-c.img is not attached. Run: bash challenges/challenge-20-new-disk/setup.sh"

# A whole disk can be a physical volume when nothing else will share it.
if ! lvm_read pvs "$disk_c" > /dev/null; then
  as_root "pvcreate needs root to write an LVM label on $disk_c." "sudo pvremove $disk_c" pvcreate -y "$disk_c"
fi
# TODO 1: the group has only disk B, about 508M, so 700M does not fit. Add disk C to the group first.
# TODO 2: this grows the volume but not the file system on it, so df shows no change.
as_root "lvextend needs root to grow $vg/data to 700M." "an LV cannot shrink safely; reset with undo.sh" lvextend -L 700M "$vg/data"

lvm_read vgs "$vg"
df -h "$mnt"
{
  echo "pv_count=$(lvm_read vgs --noheadings -o pv_count "$vg" | tr -d ' ')"
  echo "lv_bytes=$(lvm_read lvs --noheadings --units b --nosuffix -o lv_size "$vg/data" | tr -d ' ')"
  echo "fs_bytes=$(df -B1 --output=size "$mnt" | tail -1 | tr -d ' ')"
  echo "photos=$(find "$mnt" -maxdepth 1 -name 'cake-*.jpg' -type f | wc -l | tr -d ' ')"
  echo "fs_uuid=$(sudo blkid -s UUID -o value "$lv")"
} > "$evidence/p3.env"
echo "saved sandbox/c20/evidence/p3.env"
