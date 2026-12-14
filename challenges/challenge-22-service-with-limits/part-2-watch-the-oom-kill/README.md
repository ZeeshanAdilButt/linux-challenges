# Challenge 22, part 2: watch the OOM kill

A limit you never saw work is a guess. In this part you send the oven a big order, it grows past its 150 MiB, the kernel ends it inside its own cgroup, and systemd restarts it. Then `oom-report.sh` reads systemd's own record of what happened. This is mission 2 of the desktop lab "A service with limits".

## The idea

At `MemoryMax=` the kernel's OOM killer ends a process in that cgroup only, with SIGKILL. systemd watches the cgroup, so it knows why the main process died: it logs `Failed with result 'oom-kill'`, and `Restart=on-failure` starts the service again after `RestartSec=`, 2 seconds here. `systemctl show -p NRestarts` counts those automatic restarts since you last started it by hand (chapters 8.4, 8.7 and 15.3).

`MemoryMax=` alone only helps on a machine with no swap: with swap, the kernel pushes the extra memory out to disk and the service never reaches a kill. So `setup.sh` also puts `MemorySwapMax=0` in the oven's unit (`systemctl --user cat lnx-c22-oven` shows it), which says the service may use no swap at all.

## No sudo

A user service; nothing here needs `sudo`.

## Steps

| # | Do this | You should see |
|---|---|---|
| 1 | `bash challenges/challenge-22-service-with-limits/big-order.sh` | `big order sent: the oven starts to grow` |
| 2 | wait five seconds, then `journalctl --user -u lnx-c22-oven -n 12` | `oven: holding` lines up to about 130 MiB, `A process of this unit has been killed by the OOM killer.`, `Failed with result 'oom-kill'.`, then a new start |
| 3 | `systemctl --user status lnx-c22-oven --no-pager` | `Active: active (running)` with a new main PID |
| 4 | `bash challenges/challenge-22-service-with-limits/part-2-watch-the-oom-kill/oom-report.sh` | the starter: `active=`, `main_pid=` and `memory_max=` only |
| 5 | Fill in the two TODO lines | |
| 6 | Run step 4 again | `nrestarts=1`, `oom_lines=1` or more |
| 7 | `node --test challenges/challenge-22-service-with-limits/part-2-watch-the-oom-kill/test.mjs` | `pass 2` |

Do not restart the service by hand between step 1 and step 7: a manual restart sets `NRestarts` back to 0.

## What the test checks

| Test | Passes when |
|---|---|
| oom-report.sh reads NRestarts and counts oom-kill in the journal | executable bash with no TODO, an `nrestarts=` line from `NRestarts`, an `oom_lines=` line from `journalctl --user -u ... \| grep -c`, and no `systemctl --user restart`, `start` or `stop` |
| the oven was killed at its limit and systemd restarted it | the test runs your script, and its report says `memory_max=157286400`, `oom_lines` and `nrestarts` of 1 or more, and `active=active` |

The second test needs systemd. It saves `c22.p2.nrestarts_count`, `c22.p2.oom_lines_count` and `c22.p2.last_holding_mib`.

## Runs on

WSL2 with systemd on, and a Linux virtual machine, where your user systemd has the memory controller (`setup.sh` says so). `journalctl --user` needs a journal that keeps user logs; on a machine where it prints nothing, read `journalctl -u user@$(id -u).service` instead and tell your mentor. macOS: the first test runs, the second skips.
