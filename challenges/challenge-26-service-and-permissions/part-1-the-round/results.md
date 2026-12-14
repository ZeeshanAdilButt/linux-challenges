# Challenge 26, part 1: the reference run

Constructed from the documented formats of systemd 255, glibc `getent`, coreutils and `/proc`, not recorded. To be re-recorded on Ubuntu 24.04 (WSL2 with systemd, and a VM). The user `amina`, the host `amina-laptop`, the PIDs and the times are made up. One row was recorded on macOS 26.6 with Python 3.14.6 and bash 3.2 on 2026-11-15 and says so. The full walk, with what to say at each step, is in `../reference/MODEL-ANSWER.md` (reference build only).

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `bash setup.sh` | `Done. The clock started at 16:00:00. You have 20 minutes.` | the clock starts here |
| 2 | `systemctl status lnx-c26-reports --no-pager` | `Main PID: 5071 (code=exited, status=217/USER)` | systemd's own code, before Python ran |
| 3 | `journalctl -u lnx-c26-reports -n 3 --no-pager` | `Failed to determine user credentials: No such process` | the account in `User=` |
| 4 | `getent passwd lnx-c26-report lnx-c26-reports` | `lnx-c26-reports:x:998:998::/nonexistent:/usr/sbin/nologin` | only one of the two exists |
| 5 | `sudo ls -l /srv/lnx-c26-reports/out` | `-rw-r----- ... report-20261114-090000.txt` and `-rw------- ... report-20261115-160800-5120-1.txt` | old against new |
| 6 | `grep Umask /proc/5120/status` | `Umask:  0077` | the running service |
| 7 | the same `server.py`, started under `umask 0077` and then `umask 0027`, then `ls -l out \| cut -c1-10` | `-rw-------` then `-rw-r-----` | recorded on macOS 26.6 |
| 8 | `sudo -u lnx-c26-ben cat .../report-20261115-161350-5187-1.txt` | `orders: 42` `returns: 1` | after the fixes |
| 9 | `node --test .../test.mjs` | `ℹ pass 5` `ℹ fail 0` | at 14.3 minutes |
| 10 | `bash undo.sh --yes` | `challenge 26: clean` | |

## What was recorded on the Mac

`bash tools/test-all.sh challenge-26-service-and-permissions` on macOS 26.6 with Node.js 26.4.0, on 2026-11-15: the starter run skips all five tests (no systemd), and the reference run passes all five against the four reference states. See `../NOTES.md`.
