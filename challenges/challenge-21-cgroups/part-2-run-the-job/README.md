# Challenge 21, part 2: run the job inside the group

A limit that no process is under does nothing. In this part `run-job.sh` starts the report job, `lnx-c21-hog.mjs`, moves it into `lnx-c21-report` by its PID, and waits for the kernel to stop it at 100 MiB. This is mission 2 of the desktop lab "cgroups: a memory limit you can watch".

## The idea

A group holds the processes whose PIDs are in its `cgroup.procs` file, and writing a PID there moves that process, with all its threads. At `memory.max` the kernel tries to take memory back; when it cannot, the OOM killer ends a process inside that group only, with SIGKILL. The exit code is 137, which is 128 plus 9, and the `oom_kill` line of the group's `memory.events` goes up by one (chapter 15.3, chapters 6.3 and 11.3).

The job waits 2 seconds before it grows, so the script has time to move it. It stops by itself at 300 MiB, so it can never take the whole machine, even outside the group.

## Why sudo, and how to undo it

The job runs as you. Only the write into `cgroup.procs` of a root-owned group needs `sudo`, and the script says so first. When the job ends, the group is empty again. Part 4 removes the group.

## Steps

Run the commands from the root of your repository, unless a step says otherwise.

| # | Do this | You should see |
|---|---|---|
| 1 | `cd challenges/challenge-21-cgroups/part-2-run-the-job && ./run-job.sh` | the starter: `holding 290 MiB`, `holding 300 MiB`, `reached 300 MiB and nothing stopped me`, then `exit_code=0` and `hog_cgroup=` with your own session's cgroup |
| 2 | Fill in the TODO in `run-job.sh` | |
| 3 | `./run-job.sh` | `moved the job, PID ..., into /sys/fs/cgroup/lnx-c21-report`, a few `holding` lines, then `exit_code=137`, `hog_cgroup=/lnx-c21-report` and an `oom_kill` that went up by one |
| 4 | `cat /sys/fs/cgroup/lnx-c21-report/memory.events` | `max` above 0, `oom 1`, `oom_kill 1` |
| 5 | `journalctl -k -n 5` | a `Memory cgroup out of memory: Killed process ...` line for `node` |
| 6 | `cd - && node --test challenges/challenge-21-cgroups/part-2-run-the-job/test.mjs` | `pass 2` |

## What the test checks

| Test | Passes when |
|---|---|
| run-job.sh moves the job into the group by its PID and reads memory.events | the script is executable bash with no TODO, starts `lnx-c21-hog.mjs`, writes `$pid` into `$group/cgroup.procs` with `sudo tee`, and reads `memory.events` |
| the kernel ended the job at the limit, inside lnx-c21-report | `run.txt` says `hog_cgroup=/lnx-c21-report`, `finished_alone=no`, `exit_code=137`, `memory_max=104857600`, and `oom_kill_after` is bigger than `oom_kill_before` |

The second test needs Linux and skips on macOS. It saves `c21.p2.exit_code_number`, `c21.p2.last_mib` and `c21.p2.oom_kill_count`.

## Where each number comes from

`exit_code` is `$?` of `wait` for the job. `hog_cgroup` is the line the job printed from `/proc/self/cgroup` after its 2 second wait. `last_mib` is the last `holding` line before the kill; Node.js itself uses about 40 to 50 MiB, so the kill comes before 100 MiB of blocks. The two `oom_kill` numbers are read from `memory.events` before and after the run.

## Runs on

WSL2 with systemd and a Linux virtual machine, with `sudo` and cgroup v2. macOS: the first test runs, the second skips.
