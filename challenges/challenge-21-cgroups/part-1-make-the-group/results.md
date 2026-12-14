# Reference run: challenge 21, part 1

Constructed, not recorded: the author had no Linux machine. Every row follows the documented behaviour of cgroup v2 (kernel Control Group v2 documentation) and the script in this part, for the made-up user amina (UID 1000) on Ubuntu 24.04, host `amina-laptop`. To be re-recorded on Ubuntu 24.04.

Run from `challenges/challenge-21-cgroups/part-1-make-the-group`, unless the row says otherwise.

| Command | Output | Note |
|---|---|---|
| `bash challenges/challenge-21-cgroups/setup.sh` (repository root) | `ok: cgroup v2 at /sys/fs/cgroup` / `ok: the memory and pids controllers reach new groups` / `ok: node v24.11.1` / `ok: no lnx-c21-report left from an earlier run` / `saved: sandbox/c21/setup.txt` | |
| `./make-group.sh` (starter) | `sudo: /sys/fs/cgroup belongs to root, ...` / `[sudo] password for amina:` / `group=/sys/fs/cgroup/lnx-c21-report` / `memory_max=99999744` / `memory_swap_max=max` / `pids_max=max` / `procs=0` / `saved: sandbox/c21/p1/group.txt` | 100000000 rounded down to whole 4096-byte pages; swap not limited |
| `./make-group.sh` (fixed) | `group=/sys/fs/cgroup/lnx-c21-report` / `memory_max=104857600` / `memory_swap_max=0` / `pids_max=max` / `procs=0` / `saved: sandbox/c21/p1/group.txt` | the group already existed, so `mkdir` was skipped |
| `node --test challenges/challenge-21-cgroups/part-1-make-the-group/test.mjs` (repository root) | `✔ make-group.sh makes lnx-c21-report and writes 100 MiB and no swap` / `✔ the kernel stored 100 MiB and no swap for lnx-c21-report` / `ℹ pass 2` / `ℹ fail 0` | fact `c21.p1.memory_max_bytes` 104857600 |

`bash tools/test-all.sh challenge-21-cgroups` on macOS 26.6 (recorded, 2026-11-15): see NOTES.md.
