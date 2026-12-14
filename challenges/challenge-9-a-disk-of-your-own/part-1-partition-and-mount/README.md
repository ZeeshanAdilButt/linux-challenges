# Challenge 9, part 1: partition and mount

A new disk on a server is empty. Linux can see it, but nothing can be saved on it until it has a partition table, a file system and a folder to appear in. Doing that on a real disk is the one place where a typo can wipe the wrong data. So in this part your disk is a file: `sandbox/c9/disk1.img`, 512 MiB, attached to a **loop device**, which makes a file look like a disk to the kernel.

## The idea

`truncate -s 512M` makes the file. It is sparse: it says 512 MiB but uses almost no space until something is written. `losetup --find --show --partscan` attaches it to the first free loop device, such as `/dev/loop0`, and prints the name. `--partscan` makes the kernel read the partition table, so `/dev/loop0p1` and its neighbours appear.

`parted -s` writes a **GPT** partition table with three named partitions: `c9-ext4` from 1 MiB to 257 MiB, `c9-vfat` from 257 MiB to 449 MiB, and `c9-swap` from 449 MiB to the end, for part 3. GPT is the modern table; the old MBR (`msdos`) has room for four primary partitions and works up to 2 TB with 512-byte sectors (fdisk(8)).

Then `mkfs.ext4 -L c9-ext4` makes a file system on partition 1 and `mkfs.vfat -n C9VFAT` on partition 2. Each file system gets a **UUID**, a random ID written inside it. The script mounts partition 1 by `UUID=...` and partition 2 by `LABEL=C9VFAT`, never by `/dev/loop0p1`, because loop numbers and disk names depend on the order the kernel found things in. VFAT has no owners, so the mount says whose files they are with `uid=` and `gid=`.

## Why sudo, and how to undo it

| sudo step | Why it needs root | Undo |
|---|---|---|
| `losetup --find --show --partscan` | only root may attach a file to a loop device | `undo.sh` detaches it |
| `parted -s ... mklabel gpt mkpart ...` | only root may write to a disk | it lives inside `disk1.img`; `cleanup.sh 9` removes the file |
| `mkfs.ext4`, `mkfs.vfat` | the same | the same |
| `blkid -s UUID -o value` | only root may read a disk | nothing: it only reads |
| `mount UUID=...`, `mount LABEL=...` | only root may mount | `sudo umount <folder>`, or `undo.sh` |
| `chown amina: sandbox/c9/mnt/ext4` | a new file system's top folder belongs to root | `sudo chown root: <folder>` |

Every device the script writes to is the loop device of `disk1.img`. The test refuses a script that names `/dev/sd`, `/dev/vd` or `/dev/nvme`.

## Steps

Run every command from the root of your repository, `~/linux-challenges`.

| # | Do this | You should see |
|---|---|---|
| 1 | `sudo apt install -y parted dosfstools` | both are already the newest version on most Ubuntu machines |
| 2 | `node --test challenges/challenge-9-a-disk-of-your-own/part-1-partition-and-mount/test.mjs` | `fail 5` on Linux (`fail 1`, `skipped 4` on macOS) |
| 3 | `lsblk` | your real disks, such as `sda`. Write down their names: nothing below touches them |
| 4 | `challenges/challenge-9-a-disk-of-your-own/part-1-partition-and-mount/make-disk.sh` | `made sandbox/c9/disk1.img`, the `sudo:` lines, then `the kernel shows no /dev/loop0p3`: the starter wrote an MBR table with one partition |
| 5 | `lsblk -o NAME,SIZE,TYPE,PTTYPE /dev/loop0` (your loop number) | `dos` and one partition `loop0p1` of 511M |
| 6 | Fix TODO 1 (GPT, three named partitions), TODO 2 (mount by UUID) and TODO 3 (make the VFAT file system) | |
| 7 | `bash challenges/challenge-9-a-disk-of-your-own/undo.sh` | `umount` and `losetup -d` lines, then `everything is switched off` |
| 8 | the script again, as in step 4 | ends with an `lsblk` table: `loop0p1` 256M ext4 `c9-ext4`, `loop0p2` 192M vfat `C9VFAT`, `loop0p3` 63M, the first two mounted under `sandbox/c9/mnt` |
| 9 | `findmnt sandbox/c9/mnt/ext4` and `cat sandbox/c9/mnt/ext4/hello.txt` | `/dev/loop0p1 ext4 rw,relatime` and `written on c9-ext4` |
| 10 | `sudo blkid /dev/loop0p1` | `LABEL="c9-ext4" UUID="..." TYPE="ext4"` and the partition's own `PARTLABEL="c9-ext4"` |
| 11 | `node --test challenges/challenge-9-a-disk-of-your-own/part-1-partition-and-mount/test.mjs` | `pass 5`, `fail 0` |

Step 7 detaches the loop device, so step 8 starts clean and the kernel reads the new table. A table cannot be rewritten under a mounted partition: if one is still mounted, the script stops and tells you to run `undo.sh`.

If `losetup --find` gives you a bigger number, such as `loop8`, that is normal on a machine with snaps, which use loop devices of their own. The script and the tests find your loop device by its backing file, with `losetup -j sandbox/c9/disk1.img` or `/sys/block/loop*/loop/backing_file`, never by its number.

## What the test checks

| Test | Passes when |
|---|---|
| make-disk.sh has no TODO left, writes GPT, and mounts by UUID and by label | the script is executable, `bash -n` accepts it, and it holds `mklabel gpt`, `mkfs.vfat ... -n C9VFAT` and a `mount` with `UUID=`, and no `mklabel msdos`, mount by device name, real disk name or `/etc/fstab` |
| disk1.img is a 512 MiB file, attached to a loop device | the file has 536870912 bytes and a loop device's backing file is it |
| disk1.img has a GPT table with c9-ext4, c9-vfat and c9-swap | the table read from the file is GPT, the three names, starts and sizes match, and the kernel shows three partitions |
| partition 1 holds ext4 labelled c9-ext4, partition 2 holds VFAT labelled C9VFAT | read from the file: the ext4 magic number and label at partition 1, a FAT boot sector with label C9VFAT at partition 2 |
| c9-ext4 is mounted on sandbox/c9/mnt/ext4 and C9VFAT on sandbox/c9/mnt/vfat | `/proc/self/mountinfo` shows each folder with the device number of the right partition, and `hello.txt` is on both |

The first test runs anywhere. The other four need Linux and skip on macOS. None of them calls sudo: they read `/sys/block`, `/proc/self/mountinfo` and `disk1.img` itself, which is your own file.

## Where each number comes from

512 MiB is the `truncate` size. The partition starts and ends are the `mkpart` arguments; 449 MiB to the end of a 512 MiB disk leaves about 63 MiB, because GPT keeps a backup copy of the table in the last 33 sectors. The UUIDs are random, made by `mkfs`. The test saves `c9.p1.disk_mb` (512), `c9.p1.partitions_count` (3), `c9.p1.ext4_mb` (256), `c9.p1.swap_part_mb` (63) and `c9.p1.ext4_uuid_id`.

## Runs on

A Linux virtual machine and WSL2, both with `sudo`. Loop devices and mounts work in WSL2 with sudo; this was not run on WSL2 for this draft. A Codespace is a container and most likely has no loop devices you may attach: use the recorded run in chapter 12.7. macOS has no loop devices or ext4: the first test runs, the rest skip. Clean up with `undo.sh`, then `bash toolkit/cleanup.sh 9`, in that order.
