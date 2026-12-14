# Part 3: grow it onto the second disk

Chapter 12.4: a volume group takes another disk with `vgextend`, and a logical volume then grows with `lvextend`, while it stays mounted. The volume and its file system are two layers: `lvextend -L 700M` alone grows the volume, and `df` shows no change. `-r` grows the file system in the same step.

## Steps

| # | Command | What you should see |
|---|---|---|
| 1 | `bash challenges/challenge-20-new-disk/part-3-grow/grow.sh` (the starter) | `Insufficient free space`: the group has only disk B, about 508 MiB |
| 2 | fix the two TODOs in `grow.sh` | |
| 3 | `bash challenges/challenge-20-new-disk/part-3-grow/grow.sh` | `sudo:` lines for pvcreate, vgextend and lvextend, then `vgs` with `#PV 2` |
| 4 | `df -h sandbox/c20/mnt/shop-data` | a size of about `670M` |
| 5 | `ls sandbox/c20/mnt/shop-data \| wc -l` | `11`: the 10 photos and `lost+found` |
| 6 | `node --test challenges/challenge-20-new-disk/part-3-grow/test.mjs` | 2 of 2 pass |

The fstab line does not change: the UUID belongs to the file system, and growing keeps it. If you ran `lvextend` without `-r`, run `sudo resize2fs /dev/lnx-c20-vg/data` once to catch up.

## The test

- `grow.sh adds disk C with vgextend and grows the file system with the volume` (any machine)
- `on your machine, the volume is 700M over two disks, df shows it, and the photos stay` (Linux; reads `sandbox/c20/evidence/p3.env`; saves `c20.p3.lv_mb` and `c20.p3.fs_mb`)
