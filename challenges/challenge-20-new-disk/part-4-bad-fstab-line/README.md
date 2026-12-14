# Part 4: the line that would stop the next boot

Chapter 12.3. Before you trust an fstab, read the lines that were there before yours. A teammate's line for an old backup disk is still in the file, and that disk was taken out last month. Its UUID matches no disk, and it has no `nofail`, so at the next boot systemd would treat the mount as required and stop in emergency mode (fstab(5), systemd.mount(5)). On a cloud server you may not reach that console at all.

`findmnt --verify` reads every line and warns that the source is unreachable; `mount -a` does what the boot does and names the line it fails on (findmnt(8), mount(8)). The fix is the smallest change: keep a copy of the file, then turn only that line into a comment. If the disk might come back, `nofail` would also do, and the test accepts it.

## Steps

| # | Command | What you should see |
|---|---|---|
| 1 | `bash challenges/challenge-20-new-disk/part-4-bad-fstab-line/plant-old-line.sh` | `added a teammate's old line to sandbox/c20/fstab:` and three lines: your shop-data line, a comment, and `UUID=0b6d2f4e-91a3-4c57-8e2a-7f1c3d5b9a60 .../mnt/old-backup ext4 defaults 0 2` |
| 2 | `bash challenges/challenge-20-new-disk/part-4-bad-fstab-line/fix-fstab.sh` (the starter) | `findmnt --verify` with `[W] unreachable: UUID=0b6d2f4e-...`, then `mount: .../mnt/old-backup: can't find UUID=0b6d2f4e-...`, and at the end `mount -a -T exit code: 32` |
| 3 | fix the two TODOs in `fix-fstab.sh`: the copy first, then the comment | |
| 4 | `bash challenges/challenge-20-new-disk/part-4-bad-fstab-line/fix-fstab.sh` | the same warning and error in step 1 of the script, then `mount -a -T exit code: 0`, and the old line now starts with `# ` |
| 5 | `diff sandbox/c20/fstab.bak sandbox/c20/fstab` | one changed line: the old line, with `# ` in front |
| 6 | `node --test challenges/challenge-20-new-disk/part-4-bad-fstab-line/test.mjs` | 2 of 2 pass |

On a server you would do the same to `/etc/fstab`: `sudo cp /etc/fstab /etc/fstab.bak`, put `#` in front of the line, then `sudo systemctl daemon-reload` and `sudo mount -a`. The desktop lab's step `inherited-fstab` does exactly that on its own throwaway machine.

## The test

- `fix-fstab.sh copies the fstab first, then comments out only the old line` (any machine)
- `on your machine, mount -a -T runs clean, the old line is a comment, and shop-data still works` (Linux; reads `sandbox/c20/evidence/p4.env`; saves `c20.p4.mount_exit_code`)
