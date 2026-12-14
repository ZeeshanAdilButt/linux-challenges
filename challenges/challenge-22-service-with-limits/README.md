# Challenge 22: a service with limits

Chapter 16.3. The same scenario as the desktop lab "A service with limits" (`linux-lab-service-with-limits`), on your own machine, as a user service so that nothing needs `sudo`. The oven controller keeps one CPU busy, starts 30 helpers and grows without end on a big order. You hold it to a budget with one drop-in file, watch systemd enforce each limit, and read the result with `systemctl status`, `systemctl show` and the journal. No new idea: this practises chapters 8.4, 8.7 and 15.3.

## Safety

- Everything this challenge makes is named `lnx-c22-`: the user unit `~/.config/systemd/user/lnx-c22-oven.service`, its drop-in folder `lnx-c22-oven.service.d`, and `sandbox/c22`.
- The oven runs as you, under your own systemd. It stops growing at 400 MiB, and from part 1 its limit ends it at 150 MiB.
- No `sudo` anywhere.
- Undo: `bash challenges/challenge-22-service-with-limits/undo.sh`, then `bash toolkit/cleanup.sh 22`.

## Machines

WSL2 with systemd on, or a Linux virtual machine, with Node.js 24. Your user systemd must have the memory, pids and cpu controllers for the limits to bite; Ubuntu 24.04 hands them to it, and `setup.sh` checks. A Codespace usually has no systemd. macOS: the file checks run, the rest skip.

## Start

```bash
bash challenges/challenge-22-service-with-limits/setup.sh
```

It writes the user unit with the full path to your `node`, starts it, and checks which controllers your user systemd may use.

## Missions

| Mission | Part folder | Your file | Done when |
|---|---|---|---|
| 1. Hold the oven to 150 MiB with a drop-in | `part-1-memory-limit` | `limits.conf` | `MemoryMax=157286400` in `systemctl --user show` |
| 2. Send a big order and watch systemd restart the oven after the kill | `part-2-watch-the-oom-kill` | `oom-report.sh` | `nrestarts=1` and an `oom-kill` line |
| 3. Hold the oven to half of one CPU | `part-3-cpu-and-tasks` | `limits.conf` | `CPUQuotaPerSecUSec=500ms` |
| 4. Read a drop-in: what `CPUQuota=200%` allows | (in part 3's README) | none | you can say it is two full CPUs |
| 5. Hold the oven to 20 tasks and see helpers refused | `part-3-cpu-and-tasks` | `limits.conf` | `TasksMax=20` and helpers refused |

`apply.sh FILE` installs a part's `limits.conf` as the drop-in, runs `daemon-reload`, restarts the oven and prints the limits. `big-order.sh` sends the order. Each part's `test.mjs` checks your file on any machine and the running service on Linux with systemd:

```bash
node --test challenges/challenge-22-service-with-limits/part-1-memory-limit/test.mjs
```

## Commit

```bash
git add challenges/challenge-22-service-with-limits facts.json
git commit -m "Challenge 22: a service with limits"
```
