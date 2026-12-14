#!/usr/bin/env bash
# partition.sh, challenge 20 part 1: give the new disk, disk-b.img, a partition table and one partition.
# Run it as yourself, without sudo in front: it asks for sudo where it needs root, and says why.
# It writes what it sees at the end to sandbox/c20/evidence/p1.env, which the test reads.
#   bash challenges/challenge-20-new-disk/part-1-partition/partition.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
lib="$here/../lib.sh"; [[ -f "$lib" ]] || lib="$here/../../lib.sh"
source "$lib"
need_linux
disk="$(loop_of "$box/disk-b.img")"
[[ -n "$disk" ]] || fail "disk-b.img is not attached. Run: bash challenges/challenge-20-new-disk/setup.sh"
echo "the new disk is $disk"
lsblk "$disk"

if [[ ! -b "${disk}p1" ]]; then
  as_root "parted needs root to write a partition table on $disk. It erases the old map of that disk only." "$undo_all, then delete sandbox/c20/disk-b.img" \
    parted -s "$disk" mklabel msdos  # TODO 1: a new disk gets the modern kind of table
  as_root "parted needs root to add a partition to $disk." "$undo_all" \
    parted -s "$disk" mkpart shop 1MiB 100MiB  # TODO 2: one partition over the whole disk
  settle
fi

lsblk -o NAME,SIZE,TYPE,PTTYPE "$disk"
{
  echo "pttype=$(lsblk -dno PTTYPE "$disk")"
  echo "partitions=$(lsblk -lno TYPE "$disk" | grep -c part)"
  echo "p1_bytes=$(lsblk -bdno SIZE "${disk}p1")"
  echo "disk_c_pttype=$(lsblk -dno PTTYPE "$(loop_of "$box/disk-c.img")")"
} > "$evidence/p1.env"
echo "saved sandbox/c20/evidence/p1.env. Next: part-2-volume-and-mount/make-volume.sh"
