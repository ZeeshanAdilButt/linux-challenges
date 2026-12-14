# Recorded run: challenge 3, part 2

Recorded on macOS 26.6 with bash 3.2.57 and Node.js 26.4.0 on 2026-11-15, from the root of a copy of the repository. The same commands behave the same on Ubuntu 24.04, apart from the PIDs, the times and the word bash prints for a job ended by SIGTERM (`Terminated: 15` on macOS, `Terminated` on Ubuntu). The server ran in the background of a script, so the shell lines below were echoed by that script.

Before the fix (the starter `daftar-api/server.mjs`):

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `PORT=3004 node daftar-api/server.mjs &` | `daftar-api 1.0.0 listening on 127.0.0.1:3004 (pid 67960)` | |
| 2 | `curl -s -o /dev/null -w 'slow: %{http_code}\n' 'localhost:3004/slow?ms=1500' &` | | a request that takes 1.5 s |
| 3 | `kill -TERM 67960` (0.3 s later) | `slow: 000` / `Terminated: 15 ... node ...` | the server ended at once; curl got no answer (000) |
| 4 | `curl -s -o /dev/null -w 'new: %{http_code}\n' localhost:3004/health; echo "curl exit $?"` | `new: 000` / `curl exit 7` | 7: could not connect |
| 5 | `wait 67960; echo $?` | `143` | 128 + 15 |
| 6 | `node --test challenges/challenge-3-processes/part-2-clean-shutdown/test.mjs` | `✔ daftar-api starts and answers /health` / `✖ a request that is running when SIGTERM arrives still gets 200` / `✖ while it finishes, the server is still running but refuses new connections` / `✖ the server exits with code 0, not 143, within DRAIN_MS` | first failure message: `GET /slow?ms=1500 got ECONNRESET. The server ended before it answered` |

After the fix (`reference/server.mjs`):

| # | Command | Output | Note |
|---|---|---|---|
| 7 | `PORT=3004 node challenges/challenge-3-processes/part-2-clean-shutdown/reference/server.mjs &` | `daftar-api 1.0.0 listening on 127.0.0.1:3004 (pid 68020)` | |
| 8 | the same slow `curl` in the background, then `kill -TERM 68020` | | |
| 9 | `curl -s -o /dev/null -w 'new: %{http_code}\n' localhost:3004/health; echo "curl exit $?"` | `new: 000` / `curl exit 7` | new connections are refused while the slow one runs |
| 10 | (the background curl ends) | `slow: 200` | the running request was finished |
| 11 | `wait 68020; echo $?` | `0` | a clean exit |
| 12 | the server's output | `daftar-api got SIGTERM: refusing new connections, finishing running requests` / `2026-11-15T14:59:04.677Z GET /slow?ms=1500 200 1506ms` / `daftar-api stopped cleanly` | |
| 13 | `LNX_REFERENCE=1 node --test challenges/challenge-3-processes/part-2-clean-shutdown/test.mjs` | `✔ daftar-api starts and answers /health` / `✔ a request that is running when SIGTERM arrives still gets 200` / `✔ while it finishes, the server is still running but refuses new connections` / `✔ the server exits with code 0, not 143, within DRAIN_MS` / `ℹ tests 4` / `ℹ pass 4` | |
| 14 | `cat facts.json` | `"c3.p2.exit_code": 0,` / `"c3.p2.stop_ms": 1211` | two more runs gave 1207 and 1206 |

A second run of the fixed server, without `-w` in the curl commands (this is the run chapter 6.7 replays):

| # | Command | Output | Note |
|---|---|---|---|
| 15 | `PORT=3004 node challenges/challenge-3-processes/part-2-clean-shutdown/reference/server.mjs &` | `daftar-api 1.0.0 listening on 127.0.0.1:3004 (pid 92387)` | |
| 16 | `curl -s 'localhost:3004/slow?ms=1500' &` | | |
| 17 | `kill -TERM 92387` (0.3 s later) | | |
| 18 | `curl -s localhost:3004/health; echo curl exit $?` | `curl exit 7` | refused while draining |
| 19 | (the background curl ends) | `slept 1500ms` | the running request was finished |
| 20 | `wait 92387; echo $?` | `0` | |
| 21 | the server's output | `daftar-api got SIGTERM: refusing new connections, finishing running requests` / `2026-11-15T15:12:58.970Z GET /slow?ms=1500 200 1508ms` / `daftar-api stopped cleanly` | |
| 22 | `LNX_REFERENCE=1 node --test challenges/challenge-3-processes/part-2-clean-shutdown/test.mjs` | four `✔` lines, `ℹ tests 4`, `ℹ pass 4` | `c3.p2.stop_ms` 1204 |

The stop took about 1.2 s because SIGTERM arrived 0.3 s into a 1.5 s request: the server waited for the 1.2 s that were left, then exited.
