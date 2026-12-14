#!/usr/bin/env bash
# make-volume.sh, challenge 20 part 2: the new partition becomes a 300M LVM volume with ext4,
# mounted on sandbox/c20/mnt/shop-data from an fstab line, with the 10 photos copied onto it.
#   pvcreate on the partition, vgcreate lnx-c20-vg, lvcreate data 300M, mkfs.ext4 -L c20-data
#   one fstab line in sandbox/c20/fstab, mounted with mount -a -T, the way a boot reads /etc/fstab
# Run it as yourself, without sudo in front. You may run it again: it skips what is done.
#   bash challenges/challenge-20-new-disk/part-2-volume-and-mount/make-volume.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
lib="$here/../lib.sh"; [[ -f "$lib" ]] || lib="$here/../../lib.sh"
source "$lib"
need_linux
disk="$(loop_of "$box/disk-b.img")"
part="${disk}p1"
[[ -b "$part" ]] || fail "$disk has no partition 1. Run part 1 first."

# 1. The layers, from the bottom: physical volume, volume group, logical volume.
if ! lvm_read pvs "$part" > /dev/null; then
  as_root "pvcreate needs root to write an LVM label on $part." "sudo pvremove $part" pvcreate -y "$part"
fi
if ! lvm_read vgs "$vg" > /dev/null; then
  as_root "vgcreate needs root to make the volume group $vg from $part." "sudo vgremove $vg" vgcreate "$vg" "$part"
elif [[ ! -e "$lv" ]] && lvm_read lvs "$vg/data" > /dev/null; then
  as_root "vgchange needs root to switch on the logical volumes of $vg after undo.sh." "sudo vgchange -an $vg" vgchange -ay "$vg"
fi
if ! lvm_read lvs "$vg/data" > /dev/null; then
  as_root "lvcreate needs root to make the logical volume data, 300M, in $vg." "sudo lvremove $vg/data" lvcreate -y -n data -L 300M "$vg"
  settle
  as_root "mkfs.ext4 needs root to write a file system on $lv." "it lives inside disk-b.img; nothing else changes" mkfs.ext4 -q -L c20-data "$lv"
  settle
fi

# 2. The fstab line, in a copy. Its six fields: what, where, type, options, dump, check order.
uuid="$(sudo blkid -s UUID -o value "$lv")"
# The line is written afresh on every run, so a fix you make here is used at once.
# TODO 1: name the file system by its UUID, not by a device path that can change.
# TODO 2: add nofail, so a missing disk does not stop the boot.
echo "$lv $mnt ext4 defaults 0 2" > "$box/fstab"
echo "sandbox/c20/fstab:"
sed 's/^/  /' "$box/fstab"
mkdir -p "$mnt"
as_root "findmnt --verify reads the disks to check the line." "it changes nothing" findmnt --verify --tab-file "$box/fstab" || true

# 3. Mount from the line, the way the boot does, then give the top folder to you and copy the photos.
if ! findmnt -rn --mountpoint "$mnt" > /dev/null; then
  as_root "mount -a -T needs root to mount every line of sandbox/c20/fstab." "sudo umount $mnt" mount -a -T "$box/fstab"
  as_root "the new file system's top folder belongs to root; chown gives it to you." "sudo chown root: $mnt" chown "$(id -un):" "$mnt"
fi
cp -a "$box/uploads/." "$mnt/"

findmnt "$mnt"
{
  echo "lv_bytes=$(lvm_read lvs --noheadings --units b --nosuffix -o lv_size "$vg/data" | tr -d ' ')"
  echo "fstype=$(findmnt -no FSTYPE --mountpoint "$mnt")"
  echo "label=$(sudo blkid -s LABEL -o value "$lv")"
  echo "fs_uuid=$uuid"
  echo "mounted_uuid=$(findmnt -no UUID --mountpoint "$mnt")"
  echo "fstab=$(head -1 "$box/fstab")"
  echo "photos=$(find "$mnt" -maxdepth 1 -name 'cake-*.jpg' -type f | wc -l | tr -d ' ')"
} > "$evidence/p2.env"
echo "saved sandbox/c20/evidence/p2.env. Next: part-3-grow/grow.sh"
