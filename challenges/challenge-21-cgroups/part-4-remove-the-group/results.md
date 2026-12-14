# Reference run: challenge 21, part 4

Constructed, not recorded: the author had no Linux machine. The rows follow the documented behaviour of `rmdir` on a cgroup (kernel Control Group v2 documentation) and of GNU `rm`, for the made-up user amina on Ubuntu 24.04. To be re-recorded on Ubuntu 24.04.

| Command | Output | Note |
|---|---|---|
| `./remove-group.sh` (starter) | `sudo: removing /sys/fs/cgroup/lnx-c21-report needs root, ...` / `rm: cannot remove '/sys/fs/cgroup/lnx-c21-report/cgroup.controllers': Operation not permitted` / (one line for each file) | `set -e` stops the script; no `removed.txt` |
| `echo $$ \| sudo tee /sys/fs/cgroup/lnx-c21-report/cgroup.procs` (second terminal) | `5012` | that bash is now inside |
| `./remove-group.sh` (fixed) | `remove-group.sh: these processes are still in /sys/fs/cgroup/lnx-c21-report:` / `    PID USER     CMD` / `   5012 amina    -bash` / `Move them to another group or stop them first. This script stops nothing.` | exit code 3 |
| `echo $$ \| sudo tee /sys/fs/cgroup/cgroup.procs` (second terminal) | `5012` | back in the top group |
| `./remove-group.sh` (fixed) | `sudo: removing /sys/fs/cgroup/lnx-c21-report needs root, ...` / `group_exists=no` / `saved: sandbox/c21/p4/removed.txt` | |
| `node --test challenges/challenge-21-cgroups/part-4-remove-the-group/test.mjs` (repository root) | `✔ remove-group.sh checks cgroup.procs, removes with rmdir and stops nothing` / `✔ lnx-c21-report is gone` / `ℹ pass 2` | fact `c21.p4.group_exists_flag` 0 |
