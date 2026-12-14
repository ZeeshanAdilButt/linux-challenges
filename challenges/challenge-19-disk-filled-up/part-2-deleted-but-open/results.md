# Part 2 results

Rows 1, 2, 4, 5 and 6 recorded on macOS 26.6 with bash 3.2.57 and Node.js 26 on 2026-11-15, in a scratch copy of the repository. The user name is shown as amina and the repository path as ~/linux-challenges. Row 3 constructed from the documented format of `ls -l` on `/proc/PID/fd` (proc_pid_fd(5)), not recorded; to be re-recorded on Ubuntu 24.04, where `lsof` also adds `(deleted)` after the name.

| # | Command | Output | Note | Kind |
|---|---|---|---|---|
| 1 | `du -sh sandbox/c19/log` | ` 40M  sandbox/c19/log` | only `access.log` has a name | recorded |
| 2 | `lsof -nP +L1 \| grep -E 'COMMAND\|sandbox/c19'` | `COMMAND     PID   USER   FD   TYPE DEVICE  SIZE/OFF NLINK     NODE NAME`<br>`node      35768  amina   11w   REG   1,17 104857636     0 29736129 ~/linux-challenges/sandbox/c19/log/debug.log` | 100 MiB plus the first tick lines, no name left | recorded |
| 3 | `ls -l /proc/35768/fd \| grep debug` | `l-wx------ 1 amina amina 64 Nov 15 10:12 21 -> /home/amina/linux-challenges/sandbox/c19/log/debug.log (deleted)` | the same file from the process side | constructed |
| 4 | `bash .../part-2-deleted-but-open/reference/free-held.sh` | `PID 35768 holds ~/linux-challenges/sandbox/c19/log/debug.log, 104857780 bytes, with no name left`<br>`stopping the worker, PID 35768`<br>`shop worker started, PID 36416` | the reference restarts the worker | recorded |
| 5 | `lsof -nP +L1 \| grep -c sandbox/c19` | `0` | the space is back | recorded |
| 6 | `LNX_REFERENCE=1 node --test .../part-2-deleted-but-open/test.mjs` | `✔` three tests, `ℹ pass 3` | `c19.p2.held_mb` was 20, from the test's own worker | recorded |
