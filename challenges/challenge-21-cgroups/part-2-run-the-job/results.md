# Reference run: challenge 21, part 2

Constructed, not recorded: the author had no Linux machine. The rows follow the documented behaviour of cgroup v2 (`cgroup.procs`, `memory.max`, `memory.events`), bash's exit status for a signal (128 plus N) and the scripts in this part, for the made-up user amina on Ubuntu 24.04 with Node.js 24. PIDs, the last MiB before the kill and the `max` count will differ. To be re-recorded on Ubuntu 24.04.

| Command | Output | Note |
|---|---|---|
| `./run-job.sh` (starter) | `sudo: writing into ...` / `holding 290 MiB` / `holding 300 MiB` / `reached 300 MiB and nothing stopped me` / `pid=4120` / `exit_code=0` / `hog_cgroup=/user.slice/user-1000.slice/session-2.scope` / `last_mib=300` / `finished_alone=yes` / `memory_max=104857600` / `oom_kill_before=0` / `oom_kill_after=0` | the job never entered the group |
| `./run-job.sh` (fixed) | `moved the job, PID 4188, into /sys/fs/cgroup/lnx-c21-report` / `holding 40 MiB` / `holding 50 MiB` / `pid=4188` / `exit_code=137` / `hog_cgroup=/lnx-c21-report` / `last_mib=50` / `finished_alone=no` / `memory_max=104857600` / `oom_kill_before=0` / `oom_kill_after=1` | the line after `holding 50 MiB` would have passed 100 MiB with Node.js's own memory |
| (the same run, memory.events) | `low 0` / `high 0` / `max 23` / `oom 1` / `oom_kill 1` / `oom_group_kill 0` | the group pressed its limit 23 times; once the kernel could not take enough back |
| `journalctl -k -n 2` | `Nov 15 11:02:41 amina-laptop kernel: Memory cgroup out of memory: Killed process 4188 (node) total-vm:1268444kB, anon-rss:96412kB, file-rss:47104kB, shmem-rss:0kB, UID:1000 pgtables:1240kB oom_score_adj:0` | the kernel's own record |
| `node --test challenges/challenge-21-cgroups/part-2-run-the-job/test.mjs` (repository root) | `✔ run-job.sh moves the job into the group by its PID and reads memory.events` / `✔ the kernel ended the job at the limit, inside lnx-c21-report` / `ℹ pass 2` | facts `c21.p2.exit_code_number` 137, `c21.p2.last_mib` 50, `c21.p2.oom_kill_count` 1 |
