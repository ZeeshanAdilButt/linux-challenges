# Challenge 9, part 2: LVM and grow

The disk from part 1 has fixed partitions. When the 256 MiB one fills up, you cannot make it bigger without moving the partition after it. Servers avoid that with **LVM**, the Logical Volume Manager: disks go into one pool, and the volumes you mount are cut from the pool and can grow while they stay mounted. In this part you pool two disks and grow a volume past the size of either one, without losing the file on it. Then you add a third disk and take it out again, in the order a server needs when a disk must go.

## The idea

Three layers, three commands (lvm(8)):

- `pvcreate` makes a disk or partition a **physical volume** (PV): it writes a small LVM label at its start.
- `vgcreate` makes a **volume group** (VG) of one or more physical volumes: one pool of space, cut into extents of 4 MiB, the default (lvm2 `DEFAULT_EXTENT_SIZE`).
- `lvcreate` cuts a **logical volume** (LV) from the pool. To the rest of Linux it is a disk: `/dev/lnx-c9-vg/data`.

Each 512 MiB file gives 127 extents, 508 MiB, because LVM keeps its first MiB for its own metadata. Two of them make a pool of 1016 MiB. The volume `data` starts at 400 MiB, all on the first disk. `grow.sh` makes it 700 MiB, more than one disk holds, so LVM takes the rest from the second.

Growing has two steps, and that is the trap in this part. `lvextend` grows the volume. The ext4 file system inside still has its old size until `resize2fs` grows it, online, while it stays mounted. `lvextend -r` does both in one step. XFS grows the same way with `xfs_growfs` on the mount point, but XFS does not shrink in practice, and ext4 shrinks only when it is unmounted.

Taking a disk out runs the layers the other way, top down (lvremove(8), vgreduce(8), pvremove(8)). `lvremove` deletes a volume and frees its extents. `vgreduce` takes a disk out of the group, and refuses while a volume still has extents on it. `pvremove` wipes the LVM label, and refuses while the disk is in a group. Only then may `losetup -d` detach it: a disk that disappears while it is in a group leaves the group with a missing disk. `remove-disk.sh` does this with a third disk, `pv3.img`, 64 MiB, and a 32 MiB volume `scratch` cut from that disk alone, so the volume `data` is never touched.

## Why sudo, and how to undo it

| sudo step | Why it needs root | Undo |
|---|---|---|
| `losetup --find --show --partscan` | only root may attach a loop device | `undo.sh` |
| `pvcreate`, `vgcreate`, `vgextend`, `lvcreate`, `lvextend`, `resize2fs` | they write LVM labels and file systems on disks | the labels live inside `pv1.img` and `pv2.img`; `cleanup.sh 9` removes the files |
| `lvremove`, `vgreduce`, `pvremove` (in `remove-disk.sh`) | they change the LVM metadata on the disks | `remove-disk.sh` builds the scratch disk up again each time you run it |
| `pvs`, `vgs`, `lvs` | LVM reads its metadata from the disks themselves | nothing: they only read |
| `mount`, `chown` | as in part 1 | `sudo umount sandbox/c9/mnt/lvm`, or `undo.sh` |
| `vgchange -ay` (only after `undo.sh`) | switches the logical volumes on again | `vgchange -an`, which `undo.sh` runs |

## Steps

Run every command from the root of your repository, `~/linux-challenges`.

| # | Do this | You should see |
|---|---|---|
| 1 | `sudo apt install -y lvm2` | the newest version, or a short install |
| 2 | `node --test challenges/challenge-9-a-disk-of-your-own/part-2-lvm-and-grow/test.mjs` | `fail 6` on Linux (`fail 2`, `skipped 4` on macOS) |
| 3 | `challenges/challenge-9-a-disk-of-your-own/part-2-lvm-and-grow/make-lvm.sh` | two `made` lines, `pv1.img is /dev/loop1, pv2.img is /dev/loop2`, the `sudo:` lines, then `vgs`: `lnx-c9-vg 1 1 0 wz--n- 508.00m 108.00m` |
| 4 | `challenges/challenge-9-a-disk-of-your-own/part-2-lvm-and-grow/grow.sh` | `Insufficient free space: 75 extents needed, but only 27 available`: the starter's pool has one disk (TODO 1 and 2) |
| 5 | Fix TODO 1 and TODO 2 in `make-lvm.sh`, run it again | `vgextend needs root to add /dev/loop2 to lnx-c9-vg`, then `vgs`: `lnx-c9-vg 2 1 0 wz--n- 1016.00m 616.00m` |
| 6 | `grow.sh` again, as in step 4 | `Size of logical volume lnx-c9-vg/data changed from 400.00 MiB (100 extents) to 700.00 MiB (175 extents).`, but the `after:` line of `df` still says `359M`. That is the TODO in `grow.sh` |
| 7 | Fix the TODO in `grow.sh`: `lvextend -r` | |
| 8 | `sudo resize2fs /dev/lnx-c9-vg/data` | `The filesystem on /dev/lnx-c9-vg/data is now 179200 (4k) blocks long.` The volume was already 700 MiB, so `-r` would find nothing left to grow: grow the file system by hand once |
| 9 | `df -h sandbox/c9/mnt/lvm` and `cat sandbox/c9/mnt/lvm/keep.txt` | `647M` and `written before the volume grew` |
| 10 | `sudo lvs -o lv_name,lv_size,seg_size,devices lnx-c9-vg` | two rows for `data`: 508.00m on `/dev/loop1(0)` and 192.00m on `/dev/loop2(0)` |
| 11 | `lsblk /dev/loop1 /dev/loop2` | `lnx--c9--vg-data` under both disks |
| 12 | `challenges/challenge-9-a-disk-of-your-own/part-2-lvm-and-grow/remove-disk.sh` | `pv3.img is /dev/loop3`, the `sudo:` lines, `lvs` with `scratch 32.00m /dev/loop3(0)`, then `Logical volume "scratch" successfully removed.` and `remove-disk.sh: /dev/loop3 is still in lnx-c9-vg. Detaching it now would leave the group with a missing disk.`: the starter has no `vgreduce` and no `pvremove` (TODO 1 and 2) |
| 13 | Fix TODO 1 and TODO 2 in `remove-disk.sh`, run it again | the scratch disk is built up and taken apart again; at the end `Removed "/dev/loop3" from volume group "lnx-c9-vg"`, `Labels on physical volume "/dev/loop3" successfully wiped.`, then `vgs`: `lnx-c9-vg 2 1 0 wz--n- 1016.00m 316.00m` |
| 14 | `node --test challenges/challenge-9-a-disk-of-your-own/part-2-lvm-and-grow/test.mjs` | `pass 6`, `fail 0` |

If you start over after `undo.sh` and `cleanup.sh 9`, run the fixed scripts in order: `make-lvm.sh`, then `grow.sh`, and `-r` grows both at once. Your loop numbers may differ from `loop1` and `loop2`; use the ones `make-lvm.sh` prints.

In `lsblk`, a hyphen inside a volume group or volume name is written twice, so `lnx-c9-vg/data` shows as `lnx--c9--vg-data` and in `/dev/mapper`. lvm(8) asks you to use `/dev/lnx-c9-vg/data` in scripts, because that format may change.

## What the test checks

| Test | Passes when |
|---|---|
| make-lvm.sh pools both disks, and grow.sh grows the file system with the volume | both scripts are executable, `bash -n` accepts them, no TODO is left, `pvcreate` and `vgcreate` take both disks, and `lvextend` has `-r` |
| remove-disk.sh takes the scratch disk apart top down: lvremove, vgreduce, pvremove, losetup -d | `remove-disk.sh` is executable, `bash -n` accepts it, no TODO is left, and its commands run `lvremove`, `vgreduce`, `pvremove` and `losetup -d` on the scratch disk in that order |
| pv1.img and pv2.img are 512 MiB each, on two loop devices | both files have 536870912 bytes, and each is the backing file of a loop device |
| the logical volume data is 700 MiB and spans both disks | `/sys/block/dm-*/dm/name` is `lnx--c9--vg-data`, its `slaves` are the two loop devices, and its size is 734003200 bytes |
| its ext4 file system grew to fill the volume, mounted, and keep.txt survived | `sandbox/c9/mnt/lvm` is that device and ext4, the file system's size is at least 85 percent of the volume (ext4 keeps the rest for its own tables and journal), and `keep.txt` still says `written before the volume grew` |
| pv3.img was taken out of the pool: no scratch volume, no LVM label, no loop device | `sandbox/c9/pv3.img` has 67108864 bytes, no `/sys/block/dm-*/dm/name` is `lnx--c9--vg-scratch`, the first four sectors of the file hold no `LABELONE` (the start of an LVM label), no loop device has it as its backing file, and `data` is still 700 MiB |

The first two tests run anywhere. The others need Linux and skip on macOS. None calls sudo, and none uses `pvs`, `vgs` or `lvs`, which need root: they read `/sys/block`, `/proc/self/mountinfo` and the file system's own size, which `df` reads too.

## Where each number comes from

512 MiB is the `truncate` size, and 508 MiB is 127 extents of 4 MiB after LVM's first MiB. 400 MiB and 700 MiB are the `-L` values. `359M` and `647M` are `df -h` sizes: the volume's size less what ext4 keeps for its inode tables and its journal. 64 MiB is the size of `pv3.img`; it gives 15 extents, and `scratch` takes 8 of them, 32 MiB. The test saves `c9.p2.pv_count` (2), `c9.p2.lv_mb` (700), `c9.p2.fs_mb` (646 in the reference run) and `c9.p2.removed_disk_mb` (64).

## Runs on

A Linux virtual machine with `sudo`. WSL2 should work if its kernel has device-mapper, which LVM needs; this was not checked for this draft. A Codespace most likely has no loop devices: use the recorded run in chapter 12.7. On macOS the first test runs and the rest skip.
