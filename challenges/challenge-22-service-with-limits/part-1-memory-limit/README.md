# Challenge 22, part 1: a memory limit for a service

The oven controller runs as a service, `lnx-c22-oven`, and one big order can make it take all the memory. You do not edit its unit file: you add a **drop-in**, a small extra file that systemd reads after the unit, and put the limit there. This is mission 1 of the desktop lab "A service with limits", run as a user service on your own machine.

## The idea

systemd makes a cgroup for every service and writes its files from the unit's settings. `MemoryMax=` becomes `memory.max`, and `150M` means 150 MiB, 157286400 bytes (chapter 15.3). A drop-in lives in a folder named after the unit with `.d` at the end, and its settings must sit under a section header, here `[Service]`; a line outside any section is ignored with a warning. systemd reads files only after `daemon-reload`, and the service starts with the new settings after a restart (chapter 8.4). `systemctl show -p MemoryMax` prints the value systemd really uses.

## No sudo

The service is a user service: your own systemd runs it as you, so nothing here needs `sudo`. Undo: `bash challenges/challenge-22-service-with-limits/undo.sh`.

## Steps

Run the commands from the root of your repository.

| # | Do this | You should see |
|---|---|---|
| 1 | `bash challenges/challenge-22-service-with-limits/setup.sh` | `ok:` lines, then `lnx-c22-oven is active` |
| 2 | `systemctl --user show -p MemoryMax lnx-c22-oven` | `MemoryMax=infinity` |
| 3 | `bash challenges/challenge-22-service-with-limits/apply.sh challenges/challenge-22-service-with-limits/part-1-memory-limit/limits.conf` | the starter: `MemoryMax=infinity` still |
| 4 | `journalctl --user -u lnx-c22-oven -n 5` | a line that says the assignment is outside of a section and is ignored |
| 5 | Fix the TODO in `part-1-memory-limit/limits.conf`, then run step 3 again | `MemoryMax=157286400` |
| 6 | `cat /sys/fs/cgroup/user.slice/user-$(id -u).slice/user@$(id -u).service/app.slice/lnx-c22-oven.service/memory.max` | `157286400` |
| 7 | `node --test challenges/challenge-22-service-with-limits/part-1-memory-limit/test.mjs` | `pass 2` |

If step 6 says `No such file or directory`, your user units may sit directly under `user@UID.service`: run `systemctl --user status lnx-c22-oven` and read the `CGroup:` line for the path.

## What the test checks

| Test | Passes when |
|---|---|
| limits.conf sets MemoryMax=150M under [Service] | no TODO, and `MemoryMax=150M` (or `157286400`) sits under `[Service]` |
| your user systemd holds lnx-c22-oven to 157286400 bytes and it runs | `systemctl --user show -p MemoryMax --value lnx-c22-oven` prints `157286400`, and the service is active |

The second test needs systemd and skips on macOS. It saves `c22.p1.memory_max_bytes`.

## Runs on

WSL2 with systemd on, and a Linux virtual machine. The memory limit bites only if your user systemd has the memory controller; `setup.sh` says so. macOS: the first test runs, the second skips.
