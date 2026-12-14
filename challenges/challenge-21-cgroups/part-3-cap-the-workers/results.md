# Reference run: challenge 21, part 3

Constructed, not recorded: the author had no Linux machine. The rows follow the documented behaviour of `pids.max` and `pids.events` (kernel Control Group v2 documentation) and Node.js's `spawn` error code EAGAIN, for the made-up user amina on Ubuntu 24.04 with Node.js 24. How many workers start depends on how many threads Node.js runs. To be re-recorded on Ubuntu 24.04.

| Command | Output | Note |
|---|---|---|
| `./cap-workers.sh` (starter) | `oven-workers runs in the cgroup /lnx-c21-report` / `started 40 workers, none refused` / `exit_code=0` / `workers_cgroup=/lnx-c21-report` / `pids_max=max` / `started=40` / `refused=0` / `pids_events_max=0` | in the group, but with no process limit |
| `./cap-workers.sh` (fixed) | `oven-workers runs in the cgroup /lnx-c21-report` / `started 13 workers, 27 refused` / `exit_code=0` / `workers_cgroup=/lnx-c21-report` / `pids_max=20` / `started=13` / `refused=27` / `pids_events_max=27` | Node.js and its 6 threads plus 13 sleeps make 20 |
| `cat /sys/fs/cgroup/lnx-c21-report/pids.current` | `0` | the workers stopped their children |
| `node --test challenges/challenge-21-cgroups/part-3-cap-the-workers/test.mjs` (repository root) | `✔ cap-workers.sh writes 20 into pids.max and moves the workers into the group` / `✔ the kernel refused workers at 20 processes and counted it in pids.events` / `ℹ pass 2` | facts `c21.p3.started_count` 13, `c21.p3.refused_count` 27 |
