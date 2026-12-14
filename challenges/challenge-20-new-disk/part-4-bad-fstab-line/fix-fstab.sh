#!/usr/bin/env bash
# fix-fstab.sh, challenge 20 part 4: find the fstab line that would stop the next boot, and fix it.
#   1. findmnt --verify and mount -a -T show the bad line, the way they would before a reboot
#   2. keep a copy of the file, then change only that one line
#   3. mount -a -T again: it must run with no error, and your shop-data line must still work
# Run it as yourself after plant-old-line.sh. You may run it again: the copy is made only once.
#   bash challenges/challenge-20-new-disk/part-4-bad-fstab-line/fix-fstab.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
lib="$here/../lib.sh"; [[ -f "$lib" ]] || lib="$here/../../lib.sh"
source "$lib"
need_linux
tab="$box/fstab"
[[ -f "$tab" ]] || fail "there is no sandbox/c20/fstab. Run part 2 first."
grep -q "/old-backup " "$tab" || fail "sandbox/c20/fstab has no old-backup line. Run part-4-bad-fstab-line/plant-old-line.sh first."

# 1. Find it. Both commands read the copy, as they would read /etc/fstab before a reboot.
echo "findmnt --verify:"
as_root "findmnt --verify reads the disks to check each line." "it changes nothing" \
  findmnt --verify --tab-file "$tab" || true
echo "mount -a:"
as_root "mount -a -T needs root to mount every line of sandbox/c20/fstab." "nothing new is mounted while a line fails" \
  mount -a -T "$tab" || true

# 2. Keep a copy, then change only the one line.
# TODO 1: keep the file as it was before you change it: [[ -f "$tab.bak" ]] || cp "$tab" "$tab.bak"
# TODO 2: the old backup disk is gone for good, so turn its line into a comment:
#         sed -i "s|^UUID=$old_uuid |# &|" "$tab"

# 3. Prove it, the way the boot would read the file.
rc=0
as_root "mount -a -T needs root to mount every line of sandbox/c20/fstab." "sudo umount $mnt" \
  mount -a -T "$tab" || rc=$?
echo "mount -a -T exit code: $rc"
echo "sandbox/c20/fstab:"
sed 's/^/  /' "$tab"
{
  echo "mount_rc=$rc"
  echo "old_active=$(grep -v '^[[:space:]]*#' "$tab" | grep -c '/old-backup ' || true)"
  echo "old_active_without_nofail=$(grep -v '^[[:space:]]*#' "$tab" | grep '/old-backup ' | grep -vc nofail || true)"
  echo "bak_old=$(grep -c "^UUID=$old_uuid " "$tab.bak" 2> /dev/null || true)"
  echo "shop_line=$(grep -v '^[[:space:]]*#' "$tab" | grep -c " $mnt ext4 " || true)"
  echo "shop_fstype=$(findmnt -no FSTYPE --mountpoint "$mnt" || true)"
} > "$evidence/p4.env"
echo "saved sandbox/c20/evidence/p4.env."
