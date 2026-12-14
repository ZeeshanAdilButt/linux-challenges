# Challenge 21, part 3: cap the workers

Memory is not the only thing a program can use up. A loop that starts processes without end fills the kernel's process table, and then nothing on the machine can start. In this part `cap-workers.sh` holds `lnx-c21-report` to 20 processes and runs `lnx-c21-workers.mjs`, which tries to start 40. This is mission 4 of the desktop lab "cgroups: a memory limit you can watch".

## The idea

`pids.max` is the most processes and threads a group may have at once, and its default is `max`. At the limit nothing is killed: the next start fails with EAGAIN, `Resource temporarily unavailable`, and the `max` line of `pids.events` counts the refusal (chapter 15.3). Node.js itself runs a handful of threads, and they count too, so fewer than 20 workers start.

## Why sudo, and how to undo it

The workers run as you. Writing `pids.max` and `cgroup.procs` of the root-owned group needs `sudo`. The workers stop their children themselves, so the group is empty when the script ends.

## Steps

| # | Do this | You should see |
|---|---|---|
| 1 | `cd challenges/challenge-21-cgroups/part-3-cap-the-workers && ./cap-workers.sh` | the starter: `started 40 workers, none refused`, `pids_max=max` |
| 2 | Fill in the TODO in `cap-workers.sh` | |
| 3 | `./cap-workers.sh` | `started 13 workers, 27 refused` or close, `pids_max=20`, `pids_events_max` 1 or more |
| 4 | `cat /sys/fs/cgroup/lnx-c21-report/pids.current` | `0` after the run: the workers are gone |
| 5 | `cd - && node --test challenges/challenge-21-cgroups/part-3-cap-the-workers/test.mjs` | `pass 2` |

## What the test checks

| Test | Passes when |
|---|---|
| cap-workers.sh writes 20 into pids.max and moves the workers into the group | the script is executable bash with no TODO, keeps `max=20`, writes `$max` into `$group/pids.max` and `$pid` into `$group/cgroup.procs` with `sudo tee` |
| the kernel refused workers at 20 processes | `workers.txt` says `workers_cgroup=/lnx-c21-report`, `pids_max=20`, `refused` and `pids_events_max` of 1 or more, and `exit_code=0` |

The second test needs Linux. It saves `c21.p3.started_count` and `c21.p3.refused_count`.

## Where each number comes from

`started` and `refused` come from the one line the workers print. `pids_events_max` is the `max` line of the group's `pids.events`, which counts every refused start since the group was made, so it can be bigger than `refused` after a second run.

## Runs on

WSL2 with systemd and a Linux virtual machine, with `sudo` and the pids controller. macOS: the first test runs, the second skips.
