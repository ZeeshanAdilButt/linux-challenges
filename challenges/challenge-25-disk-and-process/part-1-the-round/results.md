# Challenge 25, part 1: the reference run

Constructed from the documented formats of coreutils, procps, lsof and `/proc`, not recorded. To be re-recorded on Ubuntu 24.04 (WSL2 and a VM). The user `amina`, the PIDs and the times are made up; paths are shortened. The full walk, with what to say at each step, is in `../reference/MODEL-ANSWER.md` (reference build only).

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `bash setup.sh` | `Done. The clock started at 15:20:00. You have 20 minutes.` | the clock starts here |
| 2 | `df -h sandbox/c25/disk` | `lnx-c25-disk 32M 32M 0 100% .../sandbox/c25/disk` | full |
| 3 | `du -sh sandbox/c25/disk/*` | `20M .../logs` `80K .../spool` | about 12 MB is missing from du |
| 4 | `kill 4131; sleep 1; ps -o pid,cmd -p 4131` | `4131 lnx-c25-logger ...` | still there after SIGTERM |
| 5 | `grep SigIgn /proc/4131/status` | `SigIgn: 0000000000004003` | ignores SIGTERM (4000), SIGINT and SIGHUP |
| 6 | `ps -o ppid= -p 4131` | `4127` | the watchdog |
| 7 | `lsof +L1 \| grep lnx-c25` | `lnx-c25-w 4102 amina 3w REG 0,58 12582912 0 3 .../access.log.1 (deleted)` | held by the shop on fd 3 |
| 8 | `df -h sandbox/c25/disk` | `lnx-c25-disk 32M 84K 32M 1% .../sandbox/c25/disk` | after the fixes |
| 9 | `node --test .../test.mjs` | `ℹ pass 5` `ℹ fail 0` | at 13.9 minutes |
| 10 | `bash undo.sh --yes` | `challenge 25: clean` | |

## What was recorded on the Mac

`bash tools/test-all.sh challenge-25-disk-and-process` on macOS 26.6 with Node.js 26.4.0, on 2026-11-15: the starter run skips all five tests (not Linux), and the reference run passes all five against the two reference states. See `../NOTES.md`.
