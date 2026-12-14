# Challenge 9, part 3: swap and an fstab that survives mount -a

Everything you mounted in parts 1 and 2 is gone after a reboot, because a mount lasts only until the machine stops. `/etc/fstab` is the list Linux mounts at boot. One wrong line in it, such as a UUID with a typo, can stop the boot and leave you at an emergency shell. So in this part you write the lines to a copy, `sandbox/c9/fstab`, check the copy with `findmnt --verify`, and prove it with `mount -a`, the same step the boot takes. You also add the last kind of storage: **swap**, disk space the kernel uses as slow extra memory.

## The idea

Swap can be a file or a partition. A **swap file** is the easy one on a server: no repartitioning. Three rules matter (swapon(8), mkswap(8)):

- It must have no holes. `truncate` makes a sparse file and swapon refuses it; `dd if=/dev/zero` writes every block.
- It must be mode 600, because swap holds pieces of the memory of every program, passwords included. swapon warns about any other mode. It also warns when the owner is not root; here the file stays yours so `cleanup.sh 9` can remove it, and the warning is expected.
- `mkswap` writes a header, and `swapon` switches it on. `swapon --show` lists every swap area.

The swap partition is partition 3 of `disk1.img` from part 1: the same `mkswap` and `swapon`, on `/dev/loop0p3`.

An fstab line has six fields (fstab(5)): what to mount (`UUID=...` or `LABEL=...`, never `/dev/loop0p1`), where, the type, the options, `dump` (0) and `pass`, the order `fsck` checks it at boot (1 for `/`, 2 for other file systems, 0 for none, such as swap). Swap has `none` as its mount point. Every line here has **nofail**: these disks are loop devices, and after a reboot nobody has attached them, so without nofail the boot would wait for them and fail.

`mount -a -T sandbox/c9/fstab` mounts everything in the copy that is not mounted yet, as the boot would, and `swapon -a -T` does the same for swap (mount(8), swapon(8)). If that works after you unmount everything, the file is right.

## Why sudo, and how to undo it

| sudo step | Why it needs root | Undo |
|---|---|---|
| `mkswap` on the file and on `/dev/loop0p3` | it writes a header on a disk or a file for the kernel | the header lives in your file and in `disk1.img` |
| `swapon` | only root may give the kernel swap | `sudo swapoff <file or device>`, or `undo.sh` |
| `blkid -s UUID -o value` in `write-fstab.sh` | only root may read a disk | nothing: it only reads |
| `umount`, `swapoff`, `mount -a -T`, `swapon -a -T` | only root may mount and switch swap | `undo.sh` |

Nothing in this part writes `/etc/fstab`. The test refuses a script that does.

## Steps

Run every command from the root of your repository, `~/linux-challenges`. Parts 1 and 2 must be done.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-9-a-disk-of-your-own/part-3-swap-and-fstab/test.mjs` | `fail 5` on Linux (`fail 1`, `skipped 4` on macOS) |
| 2 | `swapon --show` and `free -h` | no swap yet on a machine like the one in chapter 11.3, and `Swap: 0B` |
| 3 | `challenges/challenge-9-a-disk-of-your-own/part-3-swap-and-fstab/make-swap.sh` | mkswap's warnings about permissions `0644` and holes, then `swapon: ...: skipping - it appears to have holes.` |
| 4 | Fix TODO 1 (dd), TODO 2 (chmod 600) and TODO 3 (the partition), run it again | `has holes, so it is made again`, dd's `67108864 bytes (67 MB, 64 MiB) copied`, `Setting up swapspace version 1, size = 64 MiB (67104768 bytes)` and the same for the partition with `63 MiB`, then `swapon --show` with two lines, `file 64M` and `partition 63M` |
| 5 | `challenges/challenge-9-a-disk-of-your-own/part-3-swap-and-fstab/write-fstab.sh` | the starter writes two lines, one with `/dev/loop0p1` and no `nofail` |
| 6 | Fix TODO 1 to 3 in `write-fstab.sh`, run it again | five lines: three mounts by `UUID=` or `LABEL=`, two swap lines with `none`, every one with `nofail` |
| 7 | `sudo findmnt --verify --tab-file sandbox/c9/fstab` | two warnings (the swap file is a regular file, and `target specified more than once`), and `0 parse errors, 0 errors, 2 warnings` |
| 8 | `sudo umount sandbox/c9/mnt/ext4 sandbox/c9/mnt/vfat sandbox/c9/mnt/lvm` then `sudo swapoff sandbox/c9/swapfile /dev/loop0p3` (your loop number) | no output; `findmnt` and `swapon --show` list none of them |
| 9 | `sudo mount -a -T sandbox/c9/fstab` then `sudo swapon -a -T sandbox/c9/fstab` | no output |
| 10 | `findmnt -l -o TARGET,SOURCE,FSTYPE \| grep sandbox/c9` and `swapon --show` | the three mounts back, and both swap areas on |
| 11 | `node --test challenges/challenge-9-a-disk-of-your-own/part-3-swap-and-fstab/test.mjs` | `pass 5`, `fail 0` |

`swapoff -a` in step 8 would switch off every swap area on the machine, yours included. Name the two you made.

## The real /etc/fstab, only if you want to

The copy is the point of the challenge. On a real server the lines go into `/etc/fstab`. To try that on your own machine, make a backup first, add the lines, check them, and take them out again when you are done:

```bash
sudo cp /etc/fstab /etc/fstab.before-c9
grep -v '^#' sandbox/c9/fstab | sudo tee -a /etc/fstab
sudo findmnt --verify
sudo systemctl daemon-reload
sudo mount -a
sudo swapon -a
```

To remove them, put the backup back, and run `daemon-reload` again, because systemd makes its mount units from `/etc/fstab`:

```bash
sudo cp /etc/fstab.before-c9 /etc/fstab
sudo systemctl daemon-reload
sudo findmnt --verify
```

Remove the lines before you run `undo.sh` and `cleanup.sh 9`. If you reboot with them in, `nofail` lets the machine start without the loop devices.

## What the test checks

| Test | Passes when |
|---|---|
| make-swap.sh writes the file in full with mode 600, and write-fstab.sh uses UUIDs and nofail | both scripts are executable, `bash -n` accepts them, no TODO is left, the swap file is made with `dd` and `chmod 600`, the partition gets `mkswap` and `swapon`, and `write-fstab.sh` writes five lines, none naming a loop device and all with `nofail`; neither writes `/etc/fstab` |
| the swap file is 64 MiB, mode 600, has no holes, and is on | `sandbox/c9/swapfile` has 67108864 bytes, mode 600, as many blocks as bytes, the `SWAPSPACE2` header, and `/proc/swaps` lists it as a file |
| partition 3 of disk1.img holds swap, and it is on | its header says `SWAPSPACE2`, and `/proc/swaps` lists it as a partition |
| sandbox/c9/fstab names all five by UUID or label | five six-field lines, each with `nofail`; ext4 by the UUID in partition 1's superblock, with pass 2; vfat by `LABEL=C9VFAT`; the logical volume by a UUID that `/dev/disk/by-uuid` links to it, with pass 2; the swap file by its path and the swap partition by its UUID, both with `none` and pass 0 |
| findmnt --verify accepts sandbox/c9/fstab, and everything in it is mounted or on | `findmnt --verify --verbose --tab-file` exits 0 with no `[E]` line and no warning other than the expected ones, and every mount point is mounted and both swap areas are on |

The test runs `findmnt --verify` without sudo, where findmnt cannot read the disks themselves. It then adds one warning per disk, `cannot detect on-disk filesystem type (Permission denied)`, and the test accepts those, as it accepts the warning about the swap file. An `unreachable` UUID or label fails the test: findmnt prints it as an error, `[E] unreachable on boot required source`, and exits 1.

## Where each number comes from

64 MiB is the `dd` size (`bs=1M count=64`). mkswap keeps the first 4 KiB page for its header, so the usable size is 67104768 bytes, and `/proc/swaps` shows 65532 KiB; the partition gives 64488 KiB. The test saves `c9.p3.swapfile_kb` (65532), `c9.p3.swap_part_kb` (64488), `c9.p3.fstab_entries_count` (5) and `c9.p3.verify_warnings_count` (the number of warning lines without sudo, which also counts the `cannot detect on-disk filesystem type` lines; 6 in the latest reference run).

## Runs on

A Linux virtual machine with `sudo`. In WSL2 swap files should work on the ext4 disk; this was not checked for this draft. A Codespace most likely cannot attach loop devices or switch on swap: use the recorded run in chapter 12.7. On macOS the first test runs and the rest skip. Clean up with `undo.sh`, which runs `swapoff` first, then `bash toolkit/cleanup.sh 9`.
