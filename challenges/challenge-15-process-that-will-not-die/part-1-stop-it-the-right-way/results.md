# Recorded run: challenge 15

Recorded on macOS 26.6 with bash 3.2.57 and Node.js 26.4.0 on 2026-11-15, from the root of a scratch copy of the repository. PIDs differ on every run. On Ubuntu the steps and results are the same; `ss -ltnp` also works there, and the PPID of the keeper is the PID of a subreaper or 1.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `bash P/setup.sh` | `The orders worker holds port 3015 and will not stop. A printer queue on port 3016 must keep running.` | three programs under nohup |
| 2 | `lsof -t -iTCP:3015 -sTCP:LISTEN` | `62027` | the worker |
| 3 | `ps -o pid,ppid,stat,command -p 62027` | `  PID  PPID STAT COMMAND` / `62027 62021 S    node lnx-c15-worker.mjs 3015 ../../../sandbox/c15/run-3015/worker.log` | its parent is 62021 |
| 4 | `ps -o pid,ppid,stat,command -p 62021` | `  PID  PPID STAT COMMAND` / `62021     1 S    bash lnx-c15-keeper.sh 3015 ../../../sandbox/c15/run-3015` | the keeper; its own parent is 1, because setup.sh has ended |
| 5 | `kill 62027`, then `ps -o pid,stat,command -p 62027` | `  PID STAT COMMAND` / `62027 S    node lnx-c15-worker.mjs 3015 ../../../sandbox/c15/run-3015/worker.log` | still running |
| 6 | `cut -c26- sandbox/c15/run-3015/worker.log` | `pid 62027 listening on 3015` / `pid 62027 ignored SIGTERM` | the time stamps are cut off |
| 7 | `kill -9 62027`, two seconds, then `lsof -t -iTCP:3015 -sTCP:LISTEN` | `62060` | a new worker |
| 8 | `cut -c10- sandbox/c15/run-3015/keeper.log` | `worker ended with status 137, starting it again` | 128 + 9, SIGKILL |
| 9 | `bash P/reference/stop.sh 3015` | `  PID  PPID STAT COMMAND` / `62021     1 S    bash lnx-c15-keeper.sh 3015 ../../../sandbox/c15/run-3015` / `62060 62021 S    node lnx-c15-worker.mjs 3015 ../../../sandbox/c15/run-3015/worker.log` / `sent SIGTERM to the parent 62021` / `sent SIGTERM to 62060` / `sent SIGKILL to 62060, 3 s after SIGTERM` / `port 3015 is free` | exit 0 |
| 10 | `curl -s localhost:3016` | `printer queue` | the bystander was not touched |
| 11 | `node --test P/test.mjs` (starter) | `ℹ tests 7` / `ℹ pass 3` / `ℹ fail 4` | the four failures are the stop |
| 12 | `LNX_REFERENCE=1 node --test P/test.mjs` | `✔ setup.sh starts the keeper, the worker and the bystander` / `✔ stop.sh exits 0 and names the worker and its parent` / `✔ the keeper is gone, so nothing starts the worker again` / `✔ the port is free and stays free` / `✔ the worker was asked with SIGTERM before it was forced` / `✔ the bystander on the other port still runs` / `✔ stop.sh never stops a process by its name` / `ℹ pass 7` | fact `c15.p1.stop_ms`: 4940 |

`P` is `challenges/challenge-15-process-that-will-not-die/part-1-stop-it-the-right-way`.
