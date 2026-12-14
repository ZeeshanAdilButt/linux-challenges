# Challenge 20: the new disk

Chapter 13.4. A lab module challenge: no new idea, only module 12 (and `df` from chapter 11.2) put together. It is the same scenario as the desktop lab "A new disk: partition, mount and grow" (`linux-storage-new-disk`), on loop devices in your own repository.

The shop is short of space for photo uploads, and two new disks have arrived. Make the first one useful: a GPT partition, an LVM volume with ext4, mounted from an fstab line by UUID so it comes back after a reboot, with the photos copied onto it. Then grow the volume onto the second disk without losing a file, and fix an old fstab line that would stop the next boot.

## Safety

| What | Where | Undo |
|---|---|---|
| two 512 MiB disks, sparse files on loop devices | `sandbox/c20/disk-b.img`, `disk-c.img` | `undo.sh` detaches them; `cleanup.sh 20` removes the files |
| the volume group and the volume | `lnx-c20-vg/data`, only on those two files | `undo.sh` switches it off; it lives inside the files |
| the mount and the fstab lines | `sandbox/c20/mnt/shop-data`, and `sandbox/c20/fstab` and `fstab.bak`, copies | `undo.sh` unmounts; `/etc/fstab` is never changed |

Every script runs as you and calls `sudo` for each step that needs root, printing why and how to undo it first: only root may attach a loop device, write a partition table, run LVM, make a file system or mount. Nothing touches a real disk: the loop devices are found by their backing file under `sandbox/c20`, never by number. Always run `undo.sh` before `bash toolkit/cleanup.sh 20`.

## Machines

A Linux virtual machine with Ubuntu 24.04 and `sudo`: all four parts, with `parted`, `lvm2`, `e2fsprogs` and `util-linux` (`sudo apt install parted lvm2` if they are missing). WSL2: loop devices and ext4 work; LVM needs device-mapper in the WSL2 kernel, which was not tested. A Codespace cannot attach loop devices. On macOS the first test of each part reads your script and runs.

## Start

```bash
cat challenges/challenge-20-new-disk/setup.sh
bash challenges/challenge-20-new-disk/setup.sh
lsblk
```

## The missions

| Part | Mission | You change |
|---|---|---|
| `part-1-partition` | give disk B a GPT table and one partition over the whole disk | `partition.sh` |
| `part-2-volume-and-mount` | make a 300M LVM volume with ext4, mount it from an fstab line by UUID with nofail, copy the photos | `make-volume.sh` |
| `part-3-grow` | add disk C to the group and grow the volume and its file system to 700M while mounted | `grow.sh` |
| `part-4-bad-fstab-line` | find an old fstab line with `findmnt --verify` and `mount -a`, keep a copy, and comment out only that line | `fix-fstab.sh` (after `plant-old-line.sh`) |

```bash
node --test challenges/challenge-20-new-disk/part-1-partition/test.mjs
node --test challenges/challenge-20-new-disk/part-2-volume-and-mount/test.mjs
node --test challenges/challenge-20-new-disk/part-3-grow/test.mjs
node --test challenges/challenge-20-new-disk/part-4-bad-fstab-line/test.mjs
```

## Done when

All eight tests pass on Linux, and `facts.json` holds `c20.p1.partition_mb`, `c20.p2.lv_mb`, `c20.p3.lv_mb`, `c20.p3.fs_mb` and `c20.p4.mount_exit_code`.

## Clean up

```bash
bash challenges/challenge-20-new-disk/undo.sh
bash toolkit/cleanup.sh 20
```
