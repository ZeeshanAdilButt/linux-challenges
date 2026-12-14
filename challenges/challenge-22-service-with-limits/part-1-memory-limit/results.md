# Reference run: challenge 22, part 1

Constructed, not recorded: the author had no Linux machine. The rows follow the documented behaviour of systemd drop-ins and `MemoryMax=` (systemd.unit(5), systemd.resource-control(5)) and `systemctl show`, for the made-up user amina (UID 1000) on Ubuntu 24.04 with systemd 255 and Node.js 24. To be re-recorded on Ubuntu 24.04.

| Command | Output | Note |
|---|---|---|
| `bash .../setup.sh` | `ok: your user systemd answers` / `ok: node v24.11.1 at /home/amina/.nvm/versions/node/v24.11.1/bin/node` / `ok: your user systemd may set memory limits` / `ok: your user systemd may set pids limits` / `ok: your user systemd may set cpu limits` / `ok: lnx-c22-oven is active, main PID 6120` / `installed: ...` | |
| `systemctl --user show -p MemoryMax lnx-c22-oven` | `MemoryMax=infinity` | no limit yet |
| `bash .../apply.sh .../part-1-memory-limit/limits.conf` (starter) | `installed /home/amina/.config/systemd/user/lnx-c22-oven.service.d/limits.conf` / `MemoryMax=infinity` / `CPUQuotaPerSecUSec=infinity` / `TasksMax=4915` | the line is outside a section |
| `journalctl --user -u lnx-c22-oven -n 3` | `/home/amina/.config/systemd/user/lnx-c22-oven.service.d/limits.conf:3: Assignment outside of section. Ignoring.` | the reason |
| `bash .../apply.sh .../part-1-memory-limit/limits.conf` (fixed) | `MemoryMax=157286400` / `CPUQuotaPerSecUSec=infinity` / `TasksMax=4915` / `● lnx-c22-oven.service - Challenge 22 oven controller (lnx-c22)` / `     Active: active (running) since Sun 2026-11-15 12:10:04 UTC; 2s ago` | 150 x 1024 x 1024; TasksMax is the default |
| `node --test .../part-1-memory-limit/test.mjs` | `✔ limits.conf sets MemoryMax=150M under [Service]` / `✔ your user systemd holds lnx-c22-oven to 157286400 bytes and it runs` / `ℹ pass 2` | fact `c22.p1.memory_max_bytes` 157286400 |
