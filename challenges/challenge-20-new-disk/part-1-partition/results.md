# Part 1 results

Constructed from the documented output formats of losetup(8), lsblk(8) and parted(8) in util-linux 2.39.3 and parted 3.6, not recorded. To be re-recorded on Ubuntu 24.04. The test row was recorded on macOS 26.6 on 2026-11-15. Made-up user amina on amina-laptop.

| # | Command | Output | Note | Kind |
|---|---|---|---|---|
| 1 | `bash challenges/challenge-20-new-disk/setup.sh` | `made sandbox/c20/disk-b.img: 512 MiB, sparse`<br>`sudo: losetup needs root to attach disk-b.img to a loop device, so it acts as a disk.`<br>`      Undo: bash challenges/challenge-20-new-disk/undo.sh`<br>`disk-b.img is /dev/loop3` ... `disk-c.img is /dev/loop4` | the loop numbers depend on the machine | constructed |
| 2 | `lsblk -o NAME,SIZE,TYPE,PTTYPE /dev/loop3` (end of `partition.sh`) | `NAME      SIZE TYPE PTTYPE`<br>`loop3     512M loop gpt`<br>`└─loop3p1 511M part gpt` | one partition, 1 MiB to the end | constructed |
| 3 | `cat sandbox/c20/evidence/p1.env` | `pttype=gpt`<br>`partitions=1`<br>`p1_bytes=535822336`<br>`disk_c_pttype=` | 511 MiB is 535822336 bytes | constructed |
| 4 | `node --test .../part-1-partition/test.mjs` (starter, macOS) | `✖ partition.sh makes a gpt table ...`<br>`﹣ on your machine, ... # needs Linux` | the first failure names TODO 1 | recorded |
