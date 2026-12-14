# Recorded run: challenge 7, part 3

Recorded on macOS 26.6 with bash 3.2.57 and Node.js 26.4.0 on 2026-11-15, from the root of a copy of the repository in a scratch folder, on an 18-core Mac that other programs were also using. On a Mac, `ps` takes `command` instead of `cmd`, and `free`, `/proc` and `nproc` do not exist, so those lines are constructed for Ubuntu 24.04 from the documented formats, not recorded, and are to be re-recorded.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `PORT=3007 DATA_DIR=sandbox/c7/p3 node daftar-api/server.mjs &` | `daftar-api 1.0.0 listening on 127.0.0.1:3007 (pid 23604)` | |
| 2 | `ps -o pid,rss,vsz,command -p 23604` | `  PID    RSS      VSZ COMMAND` / `23604  57472 436286784 node daftar-api/server.mjs` | RSS 57472 KiB, about 56 MB; VSZ is address space, not RAM |
| 3 | `curl -s 'localhost:3007/alloc?mb=100'` | `holding 100 MB` | |
| 4 | `ps -o pid,rss,command -p 23604` | `  PID    RSS COMMAND` / `23604 161920 node daftar-api/server.mjs` | 104448 KiB more, about 102 MB |
| 5 | `bash .../part-3-memory-and-load/resources.sh 23604` (starter) | `rss_mb=0` / `available_mb=unknown` / `load1=0` / `cores=1` / `per_core=0.00` | the planted faults |
| 6 | `bash .../part-3-memory-and-load/reference/resources.sh 23604` | `rss_mb=158` / `available_mb=unknown` / `load1=2.44` / `cores=18` / `per_core=0.14` | `unknown` because macOS has no `/proc/meminfo` |
| 7 | `curl -s 'localhost:3007/alloc?mb=200'`, then `ps -o rss= -p 23604` | `holding 256 MB` / `322416` | the route stops at 256 MB in all |
| 8 | `kill 23604; wait 23604; echo "exit $?"` | `exit 143` | SIGTERM, 128 + 15 |
| 9 | `uptime` | `20:31  up 7 days,  5:36, 1 user, load averages: 2.41 10.33 12.40` | before busy.mjs |
| 10 | `node .../busy.mjs 70 &`, then `ps -o pid,%cpu,stat,command -p 23633` | `  PID  %CPU STAT COMMAND` / `23633 100.0 RN   node challenges/challenge-7-resources/part-3-memory-and-load/busy.mjs 70` | one core, 100%; N because zsh starts background jobs with nice 5 |
| 11 | `uptime`, 63 s later | `20:32  up 7 days,  5:37, 1 user, load averages: 2.62 8.82 11.68` | other work on the Mac was ending at the same time, so the 1-minute load rose by only 0.21 |
| 12 | `node .../busy.mjs 15 2 &`, then `ps -o pid,%cpu,command -p 24179` (in bash) | `  PID  %CPU COMMAND` / `24179 200.0 node challenges/challenge-7-resources/part-3-memory-and-load/busy.mjs 15 2` | two threads on two cores: 200% |
| 13 | `node --test challenges/challenge-7-resources/part-3-memory-and-load/test.mjs` (starter) | `✔ daftar-api holds 100 MB after GET /alloc?mb=100` / `✖ rss_mb is the server's resident memory in MB` / `﹣ available_mb is the available column, not the free one # needs Linux: ...` / `✖ load1, cores and per_core match this machine` / `ℹ pass 1` / `ℹ fail 2` / `ℹ skipped 1` | message: `rss_mb=0, but ps -o rss= -p 23719 says 162352 KiB, about 159 MB. ps prints KiB: divide by 1024 (TODO 1).` |
| 14 | `LNX_REFERENCE=1 node --test challenges/challenge-7-resources/part-3-memory-and-load/test.mjs` | `✔ daftar-api holds 100 MB after GET /alloc?mb=100` / `✔ rss_mb is the server's resident memory in MB` / `﹣ available_mb is the available column, not the free one # needs Linux: ...` / `✔ load1, cores and per_core match this machine` / `ℹ pass 3` / `ℹ skipped 1` | facts: `c7.p3.rss_mb` 159, `c7.p3.load1_avg` 1.98, `c7.p3.cores_count` 18 |

Constructed for Ubuntu 24.04 (not recorded), user `amina`, a 4-core machine with 8 GB, daftar-api as PID 4127:

| Command | Output |
|---|---|
| `free -m` (before `/alloc`) | `               total        used        free      shared  buff/cache   available` / `Mem:            7937        1834         512          45        5823        6103` / `Swap:           2047           0        2047` |
| `free -m` (after `/alloc?mb=100`) | `Mem:            7937        1936         410          45        5823        6001` |
| `nproc` | `4` |
| `uptime` (busy.mjs running for two minutes) | ` 10:14:02 up  2:31,  1 user,  load average: 1.05, 0.58, 0.24` |
| `bash .../reference/resources.sh 4127` | `rss_mb=156` / `available_mb=6001` / `load1=1.05` / `cores=4` / `per_core=0.26` |
