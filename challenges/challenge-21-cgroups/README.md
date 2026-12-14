# Challenge 21: cgroups, a memory limit you can watch

Chapter 16.2. The same scenario as the desktop lab "cgroups: a memory limit you can watch" (`linux-cgroups`), on your own machine. A nightly report job grows until the rest of the server waits for memory. You give it a cgroup with a budget, watch the kernel end it at the limit, cap its workers, and tidy up. No new idea: this practises chapters 11.3 and 15.3 and the `/sys` of chapter 14.2.

## Safety

- Everything this challenge makes is named `lnx-c21-`: the cgroup `/sys/fs/cgroup/lnx-c21-report`, and the folder `sandbox/c21` in this repository.
- The scripts run as you and call `sudo` only to write into `/sys/fs/cgroup`, which belongs to root. Each one says why before it asks.
- The job, `lnx-c21-hog.mjs`, stops by itself at 300 MiB, so it cannot take the whole machine even outside the group. The workers, `lnx-c21-workers.mjs`, stop their own children.
- Undo: `bash challenges/challenge-21-cgroups/undo.sh` removes the group (a process still inside is moved back, not stopped), then `bash toolkit/cleanup.sh 21` removes `sandbox/c21`.

## Machines

WSL2 with systemd on, or a Linux virtual machine, with `sudo`, cgroup v2 and Node.js 24. Ubuntu 24.04 has cgroup v2 with the memory and pids controllers. A Codespace is not tested. macOS has no cgroups: the script checks run there, the rest skip.

## Start

```bash
bash challenges/challenge-21-cgroups/setup.sh
```

It checks cgroup v2, the memory and pids controllers, Node.js and `sudo`, and saves what it found in `sandbox/c21/setup.txt`. It changes nothing else.

## Missions

| Mission | Part folder | Your file | Done when |
|---|---|---|---|
| 1. Make the group `lnx-c21-report` with a memory limit of 100 MiB and no swap | `part-1-make-the-group` | `make-group.sh` | `memory_max=104857600` in `sandbox/c21/p1/group.txt` |
| 2. Run the job inside the group and see the kernel stop it | `part-2-run-the-job` | `run-job.sh` | `exit_code=137` and one more `oom_kill` |
| 3. Read the record: `memory.events` line by line | (in part 2's README) | none | you can say what `max`, `oom` and `oom_kill` count |
| 4. Cap the group at 20 processes and watch starts refused | `part-3-cap-the-workers` | `cap-workers.sh` | `refused` and `pids_events_max` of 1 or more |
| 5. Empty the group and remove it | `part-4-remove-the-group` | `remove-group.sh` | `group_exists=no` |

Run the parts in order: each one uses the group the one before left. Each part's README has the steps, and its `test.mjs` checks your script on any machine and your run's evidence on Linux:

```bash
node --test challenges/challenge-21-cgroups/part-1-make-the-group/test.mjs
```

## Commit

```bash
git add challenges/challenge-21-cgroups facts.json
git commit -m "Challenge 21: a memory limit you can watch"
```
