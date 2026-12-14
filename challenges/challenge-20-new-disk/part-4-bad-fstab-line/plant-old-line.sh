#!/usr/bin/env bash
# plant-old-line.sh, challenge 20 part 4: the situation, given. You do not need to change it.
# A teammate's line for an old backup disk is still in the fstab, and that disk was taken out last
# month. Its UUID matches no disk, and it has no nofail, so at the next boot it would stop the machine
# in emergency mode. This script adds that line to sandbox/c20/fstab, the copy, and makes its folder.
# It needs no sudo and touches nothing outside sandbox/c20. You may run it again: it adds the line once.
#   bash challenges/challenge-20-new-disk/part-4-bad-fstab-line/plant-old-line.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
lib="$here/../lib.sh"; [[ -f "$lib" ]] || lib="$here/../../lib.sh"
source "$lib"
tab="$box/fstab"
[[ -f "$tab" ]] || fail "there is no sandbox/c20/fstab. Run part 2 first: it writes your line for shop-data."
mkdir -p "$box/mnt/old-backup"
if grep -q "/old-backup " "$tab"; then
  echo "sandbox/c20/fstab already has a line for old-backup:"
else
  printf '%s\n' '# backup disk for the photos, added in March' "UUID=$old_uuid $box/mnt/old-backup ext4 defaults 0 2" >> "$tab"
  echo "added a teammate's old line to sandbox/c20/fstab:"
fi
sed 's/^/  /' "$tab"
echo "Next: part-4-bad-fstab-line/fix-fstab.sh"
