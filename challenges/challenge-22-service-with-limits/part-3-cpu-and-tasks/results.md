# Reference run: challenge 22, part 3

Constructed, not recorded: the author had no Linux machine. The rows follow systemd.resource-control(5) for `CPUQuota=` and `TasksMax=`, the `cpu.max` and `pids.max` files of the kernel's Control Group v2 documentation, and Node.js's EAGAIN for a refused `spawn`, for the made-up user amina on Ubuntu 24.04 with systemd 255 and Node.js 24. How many helpers start depends on how many threads Node.js runs. To be re-recorded on Ubuntu 24.04.

| Command | Output | Note |
|---|---|---|
| `bash .../apply.sh .../part-3-cpu-and-tasks/limits.conf` (starter) | `MemoryMax=157286400` / `CPUQuotaPerSecUSec=infinity` / `TasksMax=4915` | `0.5` was ignored; no TasksMax yet |
| `journalctl --user -u lnx-c22-oven -n 10 -o cat \| grep -i quota` | `/home/amina/.config/systemd/user/lnx-c22-oven.service.d/limits.conf:4: Invalid CPU quota '0.5', ignoring.` | |
| `bash .../apply.sh .../part-3-cpu-and-tasks/limits.conf` (fixed) | `MemoryMax=157286400` / `CPUQuotaPerSecUSec=500ms` / `TasksMax=20` / `      Tasks: 20 (limit: 20)` | |
| `journalctl --user -u lnx-c22-oven -n 2 -o cat` | `Started lnx-c22-oven.service - Challenge 22 oven controller (lnx-c22).` / `oven: 10 helpers started, 20 refused` | Node.js and its threads took the other 10 tasks |
| `cat /sys/fs/cgroup/user.slice/user-1000.slice/user@1000.service/app.slice/lnx-c22-oven.service/cpu.max` | `50000 100000` | |
| `node --test .../part-3-cpu-and-tasks/test.mjs` | `✔ limits.conf keeps MemoryMax and adds CPUQuota=50% and TasksMax=20 under [Service]` / `✔ systemd uses all three limits, and the oven's helpers were refused at 20 tasks` / `ℹ pass 2` | facts `c22.p3.cpu_quota_ms` 500, `c22.p3.tasks_max_count` 20, `c22.p3.refused_count` 20 |
