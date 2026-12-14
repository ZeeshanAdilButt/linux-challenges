# Challenge 24, part 1: the reference run

Constructed from the documented output formats of coreutils, util-linux 2.39, systemd 255, Python 3.12, curl 8.5 and glibc, not recorded. To be re-recorded on Ubuntu 24.04 (WSL2 with systemd, and a VM). The user `amina`, the host `amina-laptop`, the PIDs and the times are made up; paths are shortened to `~/linux-challenges`. The full walk, with what to say at each step, is in `../reference/MODEL-ANSWER.md` (reference build only).

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `bash setup.sh` | `Done. The clock started at 14:22:00. You have 30 minutes.` | the clock starts here |
| 2 | `node --test .../test.mjs` | `ℹ pass 0` `ℹ fail 5` | before any fix, every test fails and names a next step |
| 3 | `df -h` | no line for `.../sandbox/c24/data` | the notes disk is not mounted |
| 4 | `systemctl --user --failed` | `● lnx-c24-notes.service loaded failed failed notes service (challenge 24, lnx-c24)` | the service died |
| 5 | `getent hosts notes.lnx-c24.test` | `192.0.2.24      notes.lnx-c24.test` | the name is not this machine |
| 6 | `sudo mount sandbox/c24/data` | `mount: /home/amina/linux-challenges/sandbox/c24/data: unknown filesystem type 'etx4'.` | the fstab line has a typo; `sudo findmnt --verify` flags the same type |
| 7 | `journalctl --user -u lnx-c24-notes -n 3 --no-pager` | `/usr/bin/python3: can't open file '.../sandbox/c24/app/sever.py': [Errno 2] No such file or directory` | status 2: Python ran and stopped |
| 8 | `curl -s -X POST --data hello http://127.0.0.1:3124/note` | `could not save the note: Permission denied` | after faults 1 and 2 are fixed |
| 9 | `ls -l sandbox/c24/data/notes.log` | `-rw-r--r-- 1 root root 76 Nov 15 14:22 sandbox/c24/data/notes.log` | owned by root |
| 10 | `curl -v --max-time 5 http://notes.lnx-c24.test:3124/health` | `*   Trying 192.0.2.24:3124...` `* Connection timed out after 5002 milliseconds` | silence, not a refusal |
| 11 | `node --test .../test.mjs` | `ℹ pass 5` `ℹ fail 0` | after the four fixes, at 22.1 minutes |
| 12 | `bash undo.sh --yes` | `challenge 24: clean` | |

## What was recorded on the Mac

`bash tools/test-all.sh challenge-24-broken-box` on macOS 26.6 with Node.js 26.4.0, on 2026-11-15: the starter run skips all five tests (no systemd), and the reference run passes all five against `reference/state-fixed.json` and `reference/state-broken.json`. See `../NOTES.md`.
