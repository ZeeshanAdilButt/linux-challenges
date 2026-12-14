# Part 2: deleted but still open

A teammate ran `rm sandbox/c19/log/debug.log` to free space, and the space never came back. Chapter 11.2: `rm` removes the name, and the kernel frees the data only when no program has the file open. `lsof +L1` lists open files with no name left. The worker must keep running, so the fix is a restart, not a kill: the old process closes the file and a new one opens fresh logs.

## Steps

| # | Command | What you should see |
|---|---|---|
| 1 | `du -sh sandbox/c19/log` | about `40M`: only `access.log` has a name |
| 2 | `lsof -nP +L1 \| grep sandbox/c19` | `node`, the worker's PID, `SIZE/OFF` about 104857600, `NLINK 0`, `.../debug.log` (on Ubuntu with `(deleted)` after it) |
| 3 | `ls -l /proc/$(cat sandbox/c19/log/worker.pid)/fd` (Linux) | one link ends in `debug.log (deleted)` |
| 4 | fix the TODO in `free-held.sh`, then run `bash challenges/challenge-19-disk-filled-up/part-2-deleted-but-open/free-held.sh` | `PID ... holds .../debug.log, ... bytes`, `stopping the worker`, `shop worker started, PID ...` |
| 5 | `lsof -nP +L1 \| grep -c sandbox/c19` | `0` |
| 6 | `node --test challenges/challenge-19-disk-filled-up/part-2-deleted-but-open/test.mjs` | 3 of 3 pass |

The starter ends the holder with `kill -9`. That frees the space and stops the shop too, the same mistake the desktop lab warns about. `restart-worker.sh LOGDIR` stops the worker by the PID in `LOGDIR/worker.pid` and starts a new one.

## The test

- `free-held.sh is executable, has no TODO left and bash can read it`
- `free-held.sh frees a deleted log that the worker holds, and a worker still runs` (a worker of its own in `sandbox/c19/test-p2`, with a 20 MiB `debug.log`; saves `c19.p2.held_mb`)
- `in your sandbox/c19/log, no deleted file is held and the worker runs` (skips until you run `setup.sh`)
