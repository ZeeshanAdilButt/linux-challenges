#!/usr/bin/env bash
# make-swap.sh, challenge 9 part 3: two kinds of swap, both switched on.
#   - sandbox/c9/swapfile: a 64 MiB swap file, written in full with dd, mode 600
#   - partition 3 of disk1.img (c9-swap, from part 1): a swap partition
#
#   ./make-swap.sh
#
# Run it as yourself after part 1. It asks for sudo where it needs root, and says why.
# You may run it again: swap that is already on is skipped.
# Undo it with: bash challenges/challenge-9-a-disk-of-your-own/undo.sh (it runs swapoff first)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
source "$(git -C "$here" rev-parse --show-toplevel)/challenges/challenge-9-a-disk-of-your-own/lib.sh"
need_linux

swapfile="$box/swapfile"
disk="$(loop_of "$box/disk1.img")"
[[ -n "$disk" ]] || fail "disk1.img is not attached to a loop device. Run part 1's ./make-disk.sh first."
on() { tail -n +2 /proc/swaps | awk '{print $1}' | grep -qxF "$1"; }

# 1. The swap file. dd writes all 64 MiB, so every block really exists on the disk.
#    truncate would make a sparse file full of holes, and swapon refuses a file with holes.
# TODO 1: truncate makes the file in no time, but swapon refuses it. Find out why with
# swapon's own message, then write all 64 MiB with dd instead (bs=1M count=64).
# A file with holes (fewer blocks than its size) is made again from the start.
if [[ -f "$swapfile" ]] && ! on "$swapfile" && (( $(stat -c %b "$swapfile") * 512 < $(stat -c %s "$swapfile") )); then
  echo "${swapfile#"$root"/} has holes, so it is made again"
  rm -f -- "$swapfile"
fi
if [[ ! -f "$swapfile" ]]; then
  truncate -s 64M "$swapfile"
fi

# 2. Mode 600: swap holds pieces of the memory of every program, passwords included.
#    Only the owner may read it. On a real server the owner is root too; here it stays yours,
#    so that cleanup.sh 9 can remove it, and swapon warns about that.
# TODO 2: set the mode so that only the owner can read or write the file.

# 3. Write the swap header once, then switch it on.
if ! on "$swapfile"; then
  if [[ "$(head -c 4096 "$swapfile" | tail -c 10 | tr -d '\0')" != SWAPSPACE2 ]]; then
    as_root "mkswap needs root to write a swap header into the file." "nothing: it is your file; cleanup.sh 9 removes it" \
      mkswap -L c9-swapfile "$swapfile"
  fi
  as_root "swapon needs root to give the kernel a new swap area." "sudo swapoff $swapfile" swapon "$swapfile"
fi

# 4. The swap partition: partition 3 of disk1.img.
p3="${disk}p3"
[[ -b "$p3" ]] || fail "there is no $p3. Part 1 makes three partitions; check with: lsblk $disk"
# TODO 3: if $p3 is not on yet, write a swap header on it with mkswap -L c9-swap (only when
# lsblk -no FSTYPE does not say swap yet), then switch it on with swapon. Use as_root with a
# why and an undo line for both, like step 3.

echo
swapon --show
