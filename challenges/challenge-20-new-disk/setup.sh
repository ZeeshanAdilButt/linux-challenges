#!/usr/bin/env bash
# setup.sh, challenge 20: two new 512 MiB disks for the shop, and the photos to move onto them.
#   sandbox/c20/disk-b.img and disk-c.img, sparse files, each attached to a free loop device
#   sandbox/c20/uploads, 10 photos of 1 MiB each, on your own disk
# Run it as yourself, without sudo in front. losetup needs root, so it asks for sudo and says why.
# You may run it again: it skips what is already done. Undo: bash challenges/challenge-20-new-disk/undo.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/lib.sh"
need_linux
for tool in parted pvcreate mkfs.ext4 findmnt; do
  command -v "$tool" > /dev/null || fail "$tool is missing. On Ubuntu: sudo apt install parted lvm2 e2fsprogs util-linux"
done
mkdir -p "$box/uploads" "$evidence"
for f in "$box/disk-b.img" "$box/disk-c.img"; do
  if [[ ! -f "$f" ]]; then
    truncate -s 512M "$f"
    echo "made ${f#"$root"/}: 512 MiB, sparse"
  fi
  if [[ -z "$(loop_of "$f")" ]]; then
    as_root "losetup needs root to attach $(basename "$f") to a loop device, so it acts as a disk." "$undo_all" \
      losetup --find --partscan "$f"
  fi
  echo "$(basename "$f") is $(loop_of "$f")"
done
for i in $(seq 1 10); do
  [[ -f "$box/uploads/cake-$i.jpg" ]] || head -c 1048576 /dev/urandom > "$box/uploads/cake-$i.jpg"
done
echo "10 photos in sandbox/c20/uploads. Next: part-1-partition/partition.sh"
