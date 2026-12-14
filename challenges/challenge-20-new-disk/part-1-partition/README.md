# Part 1: partition the new disk

Chapter 12.2: a new disk is a row of empty blocks, and it needs a partition table before a file system can go on it. GPT is the modern kind. `parted -s DISK mklabel gpt` writes an empty table, and `mkpart NAME 1MiB 100%` adds one partition from 1 MiB to the end.

## Steps

| # | Command | What you should see |
|---|---|---|
| 1 | `lsblk` | two `loop` disks of `512M` with no partitions |
| 2 | `losetup -j sandbox/c20/disk-b.img` | `/dev/loopN: ... (.../sandbox/c20/disk-b.img)`: the new disk |
| 3 | fix the two TODOs in `partition.sh` | |
| 4 | `bash challenges/challenge-20-new-disk/part-1-partition/partition.sh` | two `sudo:` lines with their undo, then `loopNp1  511M part` under a `gpt` disk |
| 5 | `node --test challenges/challenge-20-new-disk/part-1-partition/test.mjs` | 2 of 2 pass |

The starter writes an `msdos` table with a 99 MiB partition. If you ran it before your fix, start disk B again: `undo.sh`, `rm sandbox/c20/disk-b.img`, `setup.sh`, then `partition.sh`.

## The test

- `partition.sh makes a gpt table and one partition from 1MiB to 100%` (any machine)
- `on your machine, disk B has a GPT table with one partition of about 511 MiB` (Linux; reads `sandbox/c20/evidence/p1.env`; saves `c20.p1.partition_mb`)
