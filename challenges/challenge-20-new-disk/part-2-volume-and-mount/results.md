# Part 2 results

Constructed from the documented output formats of findmnt(8), lvs(8) and of the script itself, not recorded. To be re-recorded on Ubuntu 24.04. Made-up user amina, repository at /home/amina/linux-challenges, and a made-up UUID.

| # | Command | Output | Note | Kind |
|---|---|---|---|---|
| 1 | `bash .../make-volume.sh` (the fstab part) | `sandbox/c20/fstab:`<br>`  UUID=8c1f0a52-3b6e-4d2a-9f41-2e7d5c90ab13 /home/amina/linux-challenges/sandbox/c20/mnt/shop-data ext4 defaults,nofail 0 2` | the reference line | constructed |
| 2 | `findmnt sandbox/c20/mnt/shop-data` | `TARGET                                             SOURCE                         FSTYPE OPTIONS`<br>`/home/amina/linux-challenges/sandbox/c20/mnt/shop-data /dev/mapper/lnx--c20--vg-data ext4   rw,relatime` | device-mapper doubles each dash in the names | constructed |
| 3 | `sudo lvs lnx-c20-vg` | `  LV   VG         Attr       LSize   Pool Origin Data%  Meta%  Move Log Cpy%Sync Convert`<br>`  data lnx-c20-vg -wi-ao---- 300.00m` | | constructed |
| 4 | `cat sandbox/c20/evidence/p2.env` | `lv_bytes=314572800`<br>`fstype=ext4`<br>`label=c20-data`<br>`fs_uuid=8c1f0a52-...`<br>`mounted_uuid=8c1f0a52-...`<br>`fstab=UUID=8c1f0a52-... ... defaults,nofail 0 2`<br>`photos=10` | what the second test reads | constructed |
