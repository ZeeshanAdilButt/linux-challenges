# Challenge 21, part 1: make the group

The report job on your server grows all night until other programs wait for memory. Before you can hold it to a budget, the budget has to exist. In this part `make-group.sh` makes a cgroup, `lnx-c21-report`, and gives it a memory limit of 100 MiB with no swap. This is mission 1 of the desktop lab "cgroups: a memory limit you can watch".

## The idea

A **cgroup** is a folder under `/sys/fs/cgroup`. `mkdir` makes one, and the kernel fills it with files at once. `memory.max` holds the most memory the group may use, in bytes, and reads `max` until you write a number. A MiB is 1024 x 1024 bytes, so 100 MiB is 104857600. `memory.swap.max` set to 0 stops the group from moving memory to swap to stay under the limit (chapter 15.3).

## Why sudo, and how to undo it

`/sys/fs/cgroup` belongs to root, so the script runs `sudo mkdir` and `sudo tee` and prints why first. The files it saves are written by you. `bash challenges/challenge-21-cgroups/undo.sh` removes the group, and part 4 removes it the right way.

## Steps

Run the commands from the root of your repository, unless a step says otherwise.

| # | Do this | You should see |
|---|---|---|
| 1 | `bash challenges/challenge-21-cgroups/setup.sh` | `ok:` lines for cgroup v2 and the memory and pids controllers |
| 2 | `node --test challenges/challenge-21-cgroups/part-1-make-the-group/test.mjs` | `fail 1`, `skipped 1` before any run on Linux; the first failure names `limit=100000000` |
| 3 | `cd challenges/challenge-21-cgroups/part-1-make-the-group && ./make-group.sh` | a `sudo:` line, then `memory_max=99999744`: the kernel rounded 100 million bytes down to whole pages |
| 4 | Fix `limit=` and the TODO in `make-group.sh` | |
| 5 | `./make-group.sh` | `memory_max=104857600`, `memory_swap_max=0`, `procs=0` |
| 6 | `ls /sys/fs/cgroup/lnx-c21-report \| head` | the kernel's files: `cgroup.controllers`, `cgroup.events` and more |
| 7 | `cd - && node --test challenges/challenge-21-cgroups/part-1-make-the-group/test.mjs` | `pass 2` |

## What the test checks

| Test | Passes when |
|---|---|
| make-group.sh makes lnx-c21-report and writes 100 MiB and no swap | the script is executable bash with no TODO, names `/sys/fs/cgroup/lnx-c21-report`, uses `sudo mkdir`, `limit=` is 104857600, `100M` or `$((100 * 1024 * 1024))`, and it writes 0 into `memory.swap.max` |
| the kernel stored 100 MiB and no swap | `sandbox/c21/p1/group.txt` says `memory_max=104857600` and `memory_swap_max=0` (or `none` on a machine without swap accounting) |

The first test runs anywhere. The second reads your own run, so it needs Linux and skips on macOS. It saves `c21.p1.memory_max_bytes`.

## Where each number comes from

`group.txt` is what `cat` read back from the group's own files, so it is what the kernel stored, not what the script meant to write. 104857600 is 100 x 1024 x 1024. 99999744 is 100000000 rounded down to a multiple of the 4096-byte page.

## Runs on

WSL2 with systemd and a Linux virtual machine, with `sudo` and cgroup v2 (Ubuntu 24.04 has it). A Codespace is not tested. macOS has no cgroups: the first test runs, the second skips.
