# Challenge 22, part 3: half a CPU and 20 tasks

The oven keeps one CPU busy all the time and starts 30 helpers at every start. On a shared server both are a problem: the CPU belongs to everyone, and a bug in the helper loop could start thousands. In this part one drop-in holds the oven to 150 MiB, half of one CPU and 20 tasks. These are missions 3 and 5 of the desktop lab "A service with limits"; mission 4 there is a question about `CPUQuota=200%`.

## The idea

`CPUQuota=` writes `cpu.max`. It is a percentage of one CPU, so `50%` is half of one, written as `50000 100000`: 50 ms in every 100 ms period. A CPU limit never kills; the service waits for its next period (chapter 15.3). A value with no percent sign is not valid, and systemd ignores the line. `TasksMax=` writes `pids.max`, which counts processes and threads together. At the limit the next start fails with EAGAIN, and the oven counts those helpers as refused.

## No sudo

A user service; nothing here needs `sudo`.

## Steps

| # | Do this | You should see |
|---|---|---|
| 1 | `top`, then `q` | the oven's `node` near 100 %CPU |
| 2 | `bash challenges/challenge-22-service-with-limits/apply.sh challenges/challenge-22-service-with-limits/part-3-cpu-and-tasks/limits.conf` | the starter: `CPUQuotaPerSecUSec=infinity` and the default `TasksMax` |
| 3 | `journalctl --user -u lnx-c22-oven -n 10 -o cat \| grep -i quota` | a line that says the CPU quota `0.5` is not valid and is ignored |
| 4 | Fix the `CPUQuota=` line and the TODO in `part-3-cpu-and-tasks/limits.conf`, then run step 2 again | `CPUQuotaPerSecUSec=500ms`, `TasksMax=20` |
| 5 | `journalctl --user -u lnx-c22-oven -n 5 -o cat` | `oven: 10 helpers started, 20 refused`, or close |
| 6 | `top`, then `q` | the oven near 50 %CPU |
| 7 | `node --test challenges/challenge-22-service-with-limits/part-3-cpu-and-tasks/test.mjs` | `pass 2` |

## What the test checks

| Test | Passes when |
|---|---|
| limits.conf keeps MemoryMax and adds CPUQuota=50% and TasksMax=20 under [Service] | no TODO, and all three lines sit under `[Service]` with those values |
| systemd uses all three limits, and the oven's helpers were refused | `systemctl --user show` prints `MemoryMax=157286400`, `CPUQuotaPerSecUSec=500ms` and `TasksMax=20`, and the last `helpers started` line in the journal has 1 or more refused |

The second test needs systemd. It saves `c22.p3.cpu_quota_ms`, `c22.p3.tasks_max_count` and `c22.p3.refused_count`.

## Where each number comes from

500ms is 50% of 1000 ms, the CPU time per second. Node.js runs a handful of threads of its own, and every thread is a task, so fewer than 20 helpers start; the exact number depends on your Node.js.

## Runs on

WSL2 with systemd on, and a Linux virtual machine. `CPUQuota=` bites only if your user systemd has the cpu controller; `setup.sh` says so. macOS: the first test runs, the second skips.
