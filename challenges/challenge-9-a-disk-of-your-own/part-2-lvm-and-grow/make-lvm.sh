#!/usr/bin/env bash
# make-lvm.sh, challenge 9 part 2: two 512 MiB disks become one pool you can grow.
#   - sandbox/c9/pv1.img and pv2.img, each attached to a free loop device
#   - both loop devices made into LVM physical volumes (pvcreate)
#   - one volume group, lnx-c9-vg, made of both (vgcreate)
#   - one logical volume, data, 400 MiB (lvcreate), with ext4, mounted on sandbox/c9/mnt/lvm
#   - a file, keep.txt, written on it before it grows, so you can see that growing loses nothing
#
#   ./make-lvm.sh
#
# Run it as yourself, without sudo in front. It asks for sudo where it needs root, and says why.
# It also runs pvs, vgs and lvs with sudo to read the LVM metadata; they change nothing.
# You may run it again: it skips what is already done. Then run ./grow.sh.
# Undo it with: bash challenges/challenge-9-a-disk-of-your-own/undo.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
source "$(git -C "$here" rev-parse --show-toplevel)/challenges/challenge-9-a-disk-of-your-own/lib.sh"
need_linux
command -v pvcreate > /dev/null || fail "LVM is not installed. Install it with: sudo apt install lvm2"

lv="/dev/$vg/data"
mkdir -p "$mnt/lvm"

# 1. Two sparse 512 MiB files, each on its own loop device.
for f in "$box/pv1.img" "$box/pv2.img"; do
  if [[ ! -f "$f" ]]; then
    truncate -s 512M "$f"
    echo "made ${f#"$root"/}: 512 MiB, sparse"
  fi
done
d1="$(attach "$box/pv1.img")"
d2="$(attach "$box/pv2.img")"
echo "pv1.img is $d1, pv2.img is $d2"

# 2. Physical volumes: pvcreate writes a small LVM label at the start of each disk.
# TODO 1: only pv1 becomes a physical volume. Make it both: for d in "$d1" "$d2"; do
for d in "$d1"; do
  if ! lvm_read pvs "$d" > /dev/null; then
    as_root "pvcreate needs root to write an LVM label on $d." "sudo pvremove $d (only while it is in no volume group)" \
      pvcreate "$d"
  fi
done

# 3. The volume group: one pool made of both physical volumes.
if ! lvm_read vgs "$vg" > /dev/null; then
  # TODO 2: this pool is made of pv1 alone, so it can never hold 700 MiB. Make it of both disks.
  as_root "vgcreate needs root to make the volume group $vg from $d1." "sudo vgremove $vg (removes its logical volumes too)" \
    vgcreate "$vg" "$d1"
else
  # The group exists. If one disk is not in it yet, vgextend adds it.
  for d in "$d1" "$d2"; do
    if [[ "$(lvm_read pvs --noheadings -o vg_name "$d" | tr -d ' ')" != "$vg" ]]; then
      as_root "vgextend needs root to add $d to $vg." "sudo vgreduce $vg $d (only while nothing is stored on it)" \
        vgextend "$vg" "$d"
    fi
  done
  # After undo.sh the logical volumes are switched off. vgchange -ay switches them on again.
  if [[ ! -e "$lv" ]] && lvm_read lvs "$vg/data" > /dev/null; then
    as_root "vgchange needs root to switch on the logical volumes of $vg." "sudo vgchange -an $vg" vgchange -ay "$vg"
  fi
fi

# 4. The logical volume, 400 MiB, with ext4 on it.
if ! lvm_read lvs "$vg/data" > /dev/null; then
  as_root "lvcreate needs root to make the logical volume data in $vg." "sudo lvremove $vg/data" \
    lvcreate -n data -L 400M "$vg"
  settle
  as_root "mkfs.ext4 needs root to write a file system on $lv." "it lives inside the images; nothing else changes" \
    mkfs.ext4 -q -L c9-data "$lv"
fi

# 5. Mount it, give its top folder to you, and write keep.txt once.
if ! findmnt -rn --mountpoint "$mnt/lvm" > /dev/null; then
  as_root "mount needs root to mount $lv on ${mnt#"$root"/}/lvm." "sudo umount $mnt/lvm" mount "$lv" "$mnt/lvm"
  as_root "the new file system's top folder belongs to root; chown gives it to you." "sudo chown root: $mnt/lvm" \
    chown "$(id -un):" "$mnt/lvm"
fi
[[ -f "$mnt/lvm/keep.txt" ]] || echo "written before the volume grew" > "$mnt/lvm/keep.txt"

echo
lvm_read vgs "$vg"
lvm_read lvs "$vg"
df -h "$mnt/lvm"
