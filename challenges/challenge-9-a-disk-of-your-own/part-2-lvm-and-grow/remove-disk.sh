#!/usr/bin/env bash
# remove-disk.sh, challenge 9 part 2: take a disk out of a working pool again, top down.
#   - sandbox/c9/pv3.img, 64 MiB, on its own loop device, joins lnx-c9-vg (pvcreate, vgextend)
#   - a 32 MiB logical volume, scratch, is cut from that disk alone (lvcreate ... "$d3")
#   - then it is all taken apart in the reverse order: lvremove, vgreduce, pvremove, losetup -d
# The volume data and keep.txt are not touched.
#
#   ./remove-disk.sh
#
# Run it as yourself after ./grow.sh. It asks for sudo where it needs root, and says why.
# You may run it again: it builds the scratch disk up and takes it apart each time.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
source "$(git -C "$here" rev-parse --show-toplevel)/challenges/challenge-9-a-disk-of-your-own/lib.sh"
need_linux
lvm_read vgs "$vg" > /dev/null || fail "there is no volume group $vg. Run ./make-lvm.sh first."

# 1. A third, small disk on its own loop device.
f="$box/pv3.img"
if [[ ! -f "$f" ]]; then
  truncate -s 64M "$f"
  echo "made ${f#"$root"/}: 64 MiB, sparse"
fi
d3="$(attach "$f")"
echo "pv3.img is $d3"

# 2. Build it up: a physical volume in the group, and a volume that lives on this disk only.
if ! lvm_read pvs "$d3" > /dev/null; then
  as_root "pvcreate needs root to write an LVM label on $d3." "this script wipes it again in step 3" pvcreate "$d3"
fi
if [[ "$(lvm_read pvs --noheadings -o vg_name "$d3" | tr -d ' ')" != "$vg" ]]; then
  as_root "vgextend needs root to add $d3 to $vg." "this script takes it out again in step 3" vgextend "$vg" "$d3"
fi
if ! lvm_read lvs "$vg/scratch" > /dev/null; then
  as_root "lvcreate needs root to cut scratch, 32 MiB, from $d3 alone." "this script removes it in step 3" \
    lvcreate -y -n scratch -L 32M "$vg" "$d3"
fi
lvm_read lvs -o lv_name,lv_size,devices "$vg"

# 3. Take it apart, top down. Each layer may go only when nothing above it uses it.
as_root "lvremove needs root to delete the volume scratch and free its extents on $d3." \
  "none: a removed volume and its data are gone" lvremove -y "$vg/scratch"
# TODO 1: the disk is still in the group. Take it out: vgreduce "$vg" "$d3"
# TODO 2: the disk still has its LVM label. Wipe it: pvremove "$d3"

# 4. Detach the disk, but only once LVM has let go of it.
if [[ -n "$(lvm_read pvs --noheadings -o vg_name "$d3" | tr -d ' ')" ]]; then
  fail "$d3 is still in $vg. Detaching it now would leave the group with a missing disk. Take it out with vgreduce in step 3 first."
fi
if lvm_read pvs "$d3" > /dev/null; then
  fail "$d3 still has its LVM label, so LVM would find it again. Wipe the label with pvremove in step 3 first."
fi
as_root "losetup needs root to detach $d3 from pv3.img." "run this script again" losetup -d "$d3"

echo
lvm_read vgs "$vg"
echo "pv3.img is out of $vg, and data still holds keep.txt: $(cat "$mnt/lvm/keep.txt")"
