#!/usr/bin/env bash
# make-disk.sh, challenge 9 part 1: turn a 512 MiB file into a disk you can use.
#   - sandbox/c9/disk1.img, attached to a free loop device
#   - a GPT partition table with three partitions: c9-ext4 (256 MiB), c9-vfat (192 MiB), c9-swap (the rest)
#   - an ext4 file system on partition 1, mounted by its UUID on sandbox/c9/mnt/ext4
#   - a VFAT file system on partition 2, mounted by its label on sandbox/c9/mnt/vfat
# Partition 3 stays empty until part 3 makes it swap.
#
#   ./make-disk.sh
#
# Run it as yourself, without sudo in front. It asks for sudo where it needs root, and says why.
# It never touches a real disk: the only device it writes to is the loop device of disk1.img.
# You may run it again: it skips what is already done.
# Undo it with: bash challenges/challenge-9-a-disk-of-your-own/undo.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
source "$(git -C "$here" rev-parse --show-toplevel)/challenges/challenge-9-a-disk-of-your-own/lib.sh"
need_linux

img="$box/disk1.img"
mkdir -p "$mnt/ext4" "$mnt/vfat"

# 1. A 512 MiB file. truncate makes it sparse: it takes almost no space until something is written.
if [[ ! -f "$img" ]]; then
  truncate -s 512M "$img"
  echo "made ${img#"$root"/}: 512 MiB, sparse"
fi

# 2. Attach it to the first free loop device. From now on, $dev is a disk to Linux.
dev="$(attach "$img")"
echo "disk1.img is $dev"

# 3. The partition table: GPT, three named partitions. Sizes in MiB, so each starts on a 1 MiB boundary.
fresh=0
if [[ ! -b "${dev}p3" ]]; then
  if findmnt -rn -S "${dev}p1" > /dev/null || findmnt -rn -S "${dev}p2" > /dev/null; then
    fail "a partition of $dev is mounted, so its table cannot be rewritten. Run: $undo_all"
  fi
  # TODO 1: this writes an old MBR table (msdos) with one partition over the whole disk.
  # Make it a GPT table (mklabel gpt) with three named partitions, as the README says:
  # c9-ext4 from 1MiB to 257MiB, c9-vfat from 257MiB to 449MiB, c9-swap from 449MiB to 100%.
  as_root "parted needs root to write a partition table on $dev." "it lives inside disk1.img; $undo_all, then bash toolkit/cleanup.sh 9" \
    parted -s "$dev" mklabel msdos \
      mkpart primary ext4 1MiB 100%
  settle
  fresh=1
fi
[[ -b "${dev}p3" ]] || fail "the kernel shows no ${dev}p3. Check with: lsblk $dev"

# 4. Partition 1: ext4, mounted by its UUID.
if ! findmnt -rn --mountpoint "$mnt/ext4" > /dev/null; then
  if (( fresh )) || [[ "$(lsblk -no FSTYPE "${dev}p1")" != ext4 ]]; then
    as_root "mkfs.ext4 needs root to write a file system on ${dev}p1." "it lives inside disk1.img; nothing else changes" \
      mkfs.ext4 -F -q -L c9-ext4 "${dev}p1"
  fi
  # TODO 2: this mounts by the device name, which can change at the next boot. Read the UUID
  # with blkid -s UUID -o value (as root, like the other steps) and mount UUID=... instead.
  as_root "mount needs root to mount ${dev}p1 on ${mnt#"$root"/}/ext4." "sudo umount $mnt/ext4" \
    mount "${dev}p1" "$mnt/ext4"
  as_root "the new file system's top folder belongs to root; chown gives it to you." "sudo chown root: $mnt/ext4" \
    chown "$(id -un):" "$mnt/ext4"
  echo "written on c9-ext4" > "$mnt/ext4/hello.txt"
fi

# 5. Partition 2: VFAT, mounted by its label. VFAT has no owners, so uid= and gid= say whose files are.
if ! findmnt -rn --mountpoint "$mnt/vfat" > /dev/null; then
  if (( fresh )) || [[ "$(lsblk -no FSTYPE "${dev}p2")" != vfat ]]; then
    # TODO 3: make a VFAT file system with the label C9VFAT on ${dev}p2 (mkfs.vfat -n),
    # as root, with a why and an undo line like the ext4 step above. Then wait for udev with settle.
    :
  fi
  as_root "mount needs root to mount LABEL=C9VFAT on ${mnt#"$root"/}/vfat." "sudo umount $mnt/vfat" \
    mount -o "uid=$(id -u),gid=$(id -g)" LABEL=C9VFAT "$mnt/vfat"
  echo "written on C9VFAT" > "$mnt/vfat/hello.txt"
fi

sync
echo
lsblk -o NAME,SIZE,TYPE,FSTYPE,LABEL,UUID,MOUNTPOINTS "$dev"
