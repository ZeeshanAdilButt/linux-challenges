# Part 2: a volume, mounted by UUID

Chapters 12.3 and 12.4. The partition goes into LVM, so it can grow later: `pvcreate`, `vgcreate lnx-c20-vg`, `lvcreate -n data -L 300M`, then `mkfs.ext4 -L c20-data`. An fstab line mounts it at every start. It names the file system by its UUID, because device names follow the order the kernel finds the disks, and it has `nofail`, so a missing disk does not stop the boot.

## Steps

| # | Command | What you should see |
|---|---|---|
| 1 | read `make-volume.sh` and fix its two TODOs in the fstab line | |
| 2 | `bash challenges/challenge-20-new-disk/part-2-volume-and-mount/make-volume.sh` | `sudo:` lines for pvcreate, vgcreate, lvcreate, mkfs.ext4 and mount, then `sandbox/c20/fstab:` with `UUID=... .../mnt/shop-data ext4 defaults,nofail 0 2` |
| 3 | `findmnt sandbox/c20/mnt/shop-data` | `/dev/mapper/lnx--c20--vg-data ext4 rw,relatime` |
| 4 | `ls sandbox/c20/mnt/shop-data` | `cake-1.jpg` to `cake-10.jpg` and `lost+found` |
| 5 | `node --test challenges/challenge-20-new-disk/part-2-volume-and-mount/test.mjs` | 2 of 2 pass |

The line lives in `sandbox/c20/fstab`, and `mount -a -T sandbox/c20/fstab` mounts it the way a boot reads `/etc/fstab`, so your real fstab is never touched. On a server you would add the same line to `/etc/fstab`, run `sudo systemctl daemon-reload` and `sudo mount -a`.

## The test

- `make-volume.sh writes the fstab line with UUID= and nofail` (any machine)
- `on your machine, the volume is 300M ext4, mounted by its UUID, with the 10 photos` (Linux; reads `sandbox/c20/evidence/p2.env`; saves `c20.p2.lv_mb`)
