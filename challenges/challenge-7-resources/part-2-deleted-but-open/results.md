# Recorded run: challenge 7, part 2

Recorded on macOS 26.6 with bash 3.2.57 and Node.js 26.4.0 on 2026-11-15, from the root of a copy of the repository in a scratch folder. In the `ls` and `lsof` lines the author's user name is shown as `amina` and the repository path as `~/linux-challenges`; nothing else is changed. On a Mac, `lsof` shows the name without `(deleted)`. The Ubuntu lines at the end are constructed from the documented formats, not recorded, and are to be re-recorded on Ubuntu 24.04.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `bash challenges/challenge-7-resources/part-2-deleted-but-open/start-holder.sh` | `A holder now keeps sandbox/c7/p2/app.log open (100 MB). Delete the file, then find where the space went.` | |
| 2 | `ls -l sandbox/c7/p2` | `total 204816` / `-rw-r--r--@ 1 amina  staff  104857600 Nov 15 20:30 app.log` / `-rw-r--r--@ 1 amina  staff        179 Nov 15 20:30 holder.out` / `-rw-r--r--@ 1 amina  staff          6 Nov 15 20:30 holder.pid` | 100 MiB is 104857600 bytes |
| 3 | `df -k sandbox/c7 \| awk '{print $1,$4}'` | `Filesystem Available` / `/dev/disk3s5 529257212` | before `rm`, in KB |
| 4 | `rm sandbox/c7/p2/app.log` | (nothing) | |
| 5 | `du -sh sandbox/c7/p2` | `8.0K  sandbox/c7/p2` | `du` lost the file at once |
| 6 | `df -k sandbox/c7 \| awk '{print $1,$4}'` | `Filesystem Available` / `/dev/disk3s5 529257204` | almost the same: the blocks are still in use |
| 7 | `lsof -nP +L1 \| grep -E 'COMMAND\|app.log'` | `COMMAND     PID   USER   FD   TYPE DEVICE  SIZE/OFF NLINK     NODE NAME` / `node      23224  amina   11w   REG   1,17 104857600     0 29471540 ~/linux-challenges/sandbox/c7/p2/app.log` | NLINK 0: no name left; `11w` is file descriptor 11, open for writing |
| 8 | `bash .../part-2-deleted-but-open/who-holds-it.sh` (starter) | `total 16` / `-rw-r--r--@ 1 amina  staff  179 Nov 15 20:30 holder.out` / `-rw-r--r--@ 1 amina  staff    6 Nov 15 20:30 holder.pid` | `ls` cannot see a deleted file |
| 9 | `bash .../part-2-deleted-but-open/reference/who-holds-it.sh` | `23224 104857600 ~/linux-challenges/sandbox/c7/p2/app.log` | |
| 10 | `kill 23224` | (nothing) | SIGTERM, by PID |
| 11 | `df -k sandbox/c7 \| awk '{print $1,$4}'` | `Filesystem Available` / `/dev/disk3s5 529359372` | 102204 KB, about 100 MB, came back (read just before step 10: 529257168) |
| 12 | `node --test challenges/challenge-7-resources/part-2-deleted-but-open/test.mjs` (starter) | `✔ start-holder.sh starts a holder that wrote 100 MB into app.log` / `✔ after rm, du no longer counts the file, but the holder still has it open` / `✖ who-holds-it.sh prints the holder's PID, the size and the path` / `✔ ending the holder by its PID gives the space back` / `ℹ pass 3` / `ℹ fail 1` | message: `No line starts with the holder's PID, 23334. ls and du cannot see a deleted file: ask the processes with lsof -nP +L1, or read /proc/PID/fd on Linux.` |
| 13 | `LNX_REFERENCE=1 node --test challenges/challenge-7-resources/part-2-deleted-but-open/test.mjs` | four `✔` lines / `ℹ tests 4` / `ℹ pass 4` / `ℹ fail 0` | facts: `c7.p2.held_mb` 100, `c7.p2.freed_mb` 100 |

Constructed for Ubuntu 24.04 (not recorded), user `amina` (UID 1000), PID 4211:

| Command | Output |
|---|---|
| `lsof -nP +L1 \| grep sandbox/c7` | `node    4211 amina   21w   REG    8,1 104857600     0 393287 /home/amina/linux-challenges/sandbox/c7/p2/app.log (deleted)` |
| `ls -l /proc/4211/fd \| grep deleted` | `l-wx------ 1 amina amina 64 Nov 15 10:02 21 -> /home/amina/linux-challenges/sandbox/c7/p2/app.log (deleted)` |
