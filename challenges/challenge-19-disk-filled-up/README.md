# Challenge 19: the disk that filled up

Chapter 13.3. A lab module challenge: no new idea, only modules 8, 11 and 12 put together. It is the same scenario as the desktop lab "The disk that filled up" (`linux-lab-disk-filled-up`), set up in your own repository.

The shop server said `No space left on device` last night. Three things are wrong at once: a hidden cache grew in the shop folder, a teammate deleted a debug log that the shop worker still writes to, and the access log has never been rotated. Measure first, free the space safely, and stop it happening again.

## Safety

| What | Where | Undo |
|---|---|---|
| the shop folder, about 121 MiB | `sandbox/c19/shop/` | `bash toolkit/cleanup.sh 19` |
| the logs, 40 MiB plus 100 MiB held open | `sandbox/c19/log/` | `undo.sh`, then `cleanup.sh 19` |
| the shop worker, `lnx-c19-worker` | a Node.js process; its PID is in `sandbox/c19/log/worker.pid`; it ends by itself after one hour | `bash challenges/challenge-19-disk-filled-up/undo.sh` |

Nothing needs `sudo`. `setup.sh` writes about 260 MB and refuses to start unless 2 GB would still be free. The worker is stopped by its PID, never by name.

## Machines

WSL2, a Linux virtual machine, a Codespace and macOS for parts 1 and 2 (they need `du`, `sort -h` and `lsof` or `/proc`). Part 3 needs `logrotate`, which Ubuntu has and macOS does not: on a Mac its first test still runs.

## Start

```bash
cat challenges/challenge-19-disk-filled-up/setup.sh
bash challenges/challenge-19-disk-filled-up/setup.sh
du -sh sandbox/c19/shop/*
du -sh sandbox/c19/log
```

## The missions

| Part | Mission | You change |
|---|---|---|
| `part-1-what-fills` | find the folder that fills the shop folder, hidden ones included, and remove only the cache | `biggest.sh` |
| `part-2-deleted-but-open` | find the deleted log still held open and free its space by restarting the worker | `free-held.sh` |
| `part-3-rotate-the-log` | write a logrotate rule with `copytruncate` and run it once | `logrotate.conf` |

```bash
node --test challenges/challenge-19-disk-filled-up/part-1-what-fills/test.mjs
node --test challenges/challenge-19-disk-filled-up/part-2-deleted-but-open/test.mjs
node --test challenges/challenge-19-disk-filled-up/part-3-rotate-the-log/test.mjs
```

## Done when

All nine tests pass on Ubuntu (on a Mac, seven pass and two skip), and `facts.json` holds `c19.p1.shop_after_mb`, `c19.p2.held_mb`, `c19.p3.copies_count` and, on Linux, `c19.p3.access_after_kb`.

## Clean up

```bash
bash challenges/challenge-19-disk-filled-up/undo.sh
bash toolkit/cleanup.sh 19
```
