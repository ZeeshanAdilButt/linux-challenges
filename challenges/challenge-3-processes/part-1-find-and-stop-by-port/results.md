# Recorded run: challenge 3, part 1

Recorded on macOS 26.6 with bash 3.2.57 and Node.js 26.4.0 on 2026-11-15, from the root of a copy of the repository. Steps 1 to 10 were recorded. The `lsof -i :3003` and `ss -ltnp` lines at the end are constructed from the documented output format, not recorded, for user `amina` (UID 1000) on Ubuntu; to be re-recorded on Ubuntu 24.04. On a Mac, `ps` takes `command` where Linux also accepts `cmd`. PIDs differ on every run.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `bash challenges/challenge-3-processes/part-1-find-and-stop-by-port/start-stray.sh 3003` | `A stray server now holds port 3003. Find it by its port and stop it with SIGTERM.` | the stray runs in the background, under nohup |
| 2 | `lsof -t -iTCP:3003 -sTCP:LISTEN` | `67284` | only the PID of the program that listens |
| 3 | `ps -o pid,ppid,stat,command -p 67284` | `  PID  PPID STAT COMMAND` / `67284 67280 S    node lnx-c3-stray.mjs 3003` | PPID 67280 is the watcher; S means sleeping, waiting for work |
| 4 | `ps -ef \| grep lnx-c3 \| grep -v grep \| wc -l` | `2`, padded with spaces by the macOS `wc` | the stray and its watcher |
| 5 | `kill 67284` | (nothing) | plain kill sends SIGTERM |
| 6 | `cat sandbox/c3/stray.exit` | `143` | 128 + 15: ended by SIGTERM |
| 7 | `lsof -t -iTCP:3003 -sTCP:LISTEN; echo $?` | `1` | lsof found nothing, so the port is free |
| 8 | `bash challenges/challenge-3-processes/part-1-find-and-stop-by-port/reference/stop-by-port.sh 3003` (after step 1 again) | `port 3003 is held by PID 67309:` / `  PID  PPID STAT COMMAND` / `67309 67306 S    node lnx-c3-stray.mjs 3003` / `sent SIGTERM to 67309` / `PID 67309 has ended; port 3003 is free` | the reference script does steps 2 to 7 |
| 9 | `kill -9 67330`, then `cat sandbox/c3/stray.exit` (after step 1 again) | `137` | 128 + 9: SIGKILL, which the test rejects |
| 10 | `bash .../reference/stop-by-port.sh 3003` | `nothing listens on port 3003` | exit 1, the failure case |
| 11 | `LNX_REFERENCE=1 node --test challenges/challenge-3-processes/part-1-find-and-stop-by-port/test.mjs` | `✔ start-stray.sh starts a stray that holds a port` / `✔ stop-by-port.sh exits 0 and names the PID it stopped` / `✔ the port is free afterwards` / `✔ the stray ended by SIGTERM (143), not SIGKILL (137)` / `✔ stop-by-port.sh says so and exits 1 when nothing listens` / `ℹ tests 5` / `ℹ pass 5` | facts: `c3.p1.exit_code` 143 |
| 12 | `bash toolkit/cleanup.sh 3` | `removing folder .../sandbox/c3` / `challenge 3: clean` | the path is shortened here |

Constructed for Ubuntu 24.04 (not recorded):

| Command | Output |
|---|---|
| `lsof -i :3003` | `COMMAND  PID  USER   FD   TYPE DEVICE SIZE/OFF NODE NAME` / `node    4127 amina   21u  IPv4  41822      0t0  TCP localhost:3003 (LISTEN)` |
| `ss -ltnp 'sport = :3003'` | `State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process` / `LISTEN 0      511        127.0.0.1:3003      0.0.0.0:*     users:(("node",pid=4127,fd=21))` |
