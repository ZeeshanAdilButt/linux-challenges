# Part 3 results

Constructed from the documented output formats of lvextend(8), vgs(8) and df(1), and the LVM default extent of 4 MiB, not recorded. To be re-recorded on Ubuntu 24.04 (lvm2 2.03.16), in particular the file system lines that `lvextend -r` prints and the exact df size.

| # | Command | Output | Note | Kind |
|---|---|---|---|---|
| 1 | `bash .../grow.sh` (starter, after its pvcreate) | `  Insufficient free space: 100 extents needed, but only 52 available` | 700 MiB is 175 extents of 4 MiB, the volume has 75, and disk B has 127 in all; wording from the lvm2 source message | constructed |
| 2 | `sudo vgs lnx-c20-vg` (after the reference) | `  VG         #PV #LV #SN Attr   VSize    VFree`<br>`  lnx-c20-vg   2   1   0 wz--n- 1016.00m 316.00m` | 127 extents of 4 MiB on each disk | constructed |
| 3 | `df -h sandbox/c20/mnt/shop-data` | `Filesystem                     Size  Used Avail Use% Mounted on`<br>`/dev/mapper/lnx--c20--vg-data  672M   11M  623M   2% /home/amina/linux-challenges/sandbox/c20/mnt/shop-data` | ext4 keeps some blocks for itself | constructed |
| 4 | `cat sandbox/c20/evidence/p3.env` | `pv_count=2`<br>`lv_bytes=734003200`<br>`fs_bytes=703791104`<br>`photos=10`<br>`fs_uuid=8c1f0a52-...` | 700 MiB volume; the UUID did not change | constructed |
