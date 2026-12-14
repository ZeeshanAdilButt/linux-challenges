#!/usr/bin/env bash
# grow.sh, challenge 9 part 2: grow the logical volume data from 400 MiB to 700 MiB, while it is
# mounted, and grow its ext4 file system with it. keep.txt must still be there afterwards.
#
#   ./grow.sh
#
# Run it as yourself after ./make-lvm.sh. It asks for sudo where it needs root, and says why.
# You may run it again: a volume that is already 700 MiB is not grown twice.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
source "$(git -C "$here" rev-parse --show-toplevel)/challenges/challenge-9-a-disk-of-your-own/lib.sh"
need_linux

lv="/dev/$vg/data"
want=$((700 * 1024 * 1024))
[[ -e "$lv" ]] || fail "there is no $lv. Run ./make-lvm.sh first."
findmnt -rn --mountpoint "$mnt/lvm" > /dev/null || fail "$lv is not mounted on ${mnt#"$root"/}/lvm. Run ./make-lvm.sh again."

echo "before:"
df -h "$mnt/lvm"

# 1. The volume. 700 MiB is more than one 512 MiB disk holds, so the new extents come from the second.
# TODO: run this, then compare the two df lines. Why did the size not change? Chapter 12.4 says;
# fix this line so the file system grows with the volume.
size="$(lvm_read lvs --noheadings --nosuffix --units b -o lv_size "$vg/data" | tr -d ' ')"
if (( size < want )); then
  as_root "lvextend needs root to give $vg/data more extents." \
    "none while mounted: ext4 shrinks only unmounted, and XFS does not shrink" \
    lvextend -L 700M "$vg/data"
else
  echo "$vg/data is already $((size / 1024 / 1024)) MiB."
fi

echo "after:"
df -h "$mnt/lvm"
echo "keep.txt says: $(cat "$mnt/lvm/keep.txt")"
