# Challenge 21, part 4: remove the group

A cgroup left behind is a trap for the next person: a process moved into it by mistake inherits an old limit nobody remembers. In this part `remove-group.sh` removes `lnx-c21-report`, but only when it is empty. This is mission 5 of the desktop lab "cgroups: a memory limit you can watch".

## The idea

The files in a cgroup folder belong to the kernel, so `rm` cannot delete them: `rm -r` says `Operation not permitted` for every file. You remove the whole group with `rmdir`, and the kernel drops its files with it. `rmdir` fails with `Device or resource busy` while a process is still in `cgroup.procs`, or while the group has a child group.

The starter uses `sudo rm -r`, the planted fault. Your script must look at `cgroup.procs` first, and if a process is inside, name it and stop, because the script cannot know whether that process matters.

## Why sudo, and how to undo it

Removing a group under `/sys/fs/cgroup` needs root. There is nothing to undo: part 1 makes the group again if you want to repeat the challenge.

## Steps

| # | Do this | You should see |
|---|---|---|
| 1 | `cd challenges/challenge-21-cgroups/part-4-remove-the-group && ./remove-group.sh` | the starter: many lines of `rm: cannot remove '/sys/fs/cgroup/lnx-c21-report/...': Operation not permitted` |
| 2 | `ls -d /sys/fs/cgroup/lnx-c21-report` | the group is still there |
| 3 | Rewrite the removal in `remove-group.sh`: read `cgroup.procs`, stop with a message if it is not empty, else `sudo rmdir` | |
| 4 | In a second terminal, `echo $$ \| sudo tee /sys/fs/cgroup/lnx-c21-report/cgroup.procs`, then run `./remove-group.sh` in the first | your script names that bash and stops with exit code 3 |
| 5 | In the second terminal, `echo $$ \| sudo tee /sys/fs/cgroup/cgroup.procs` to move it back to the top group, then run `./remove-group.sh` again | `group_exists=no` |
| 6 | `cd - && node --test challenges/challenge-21-cgroups/part-4-remove-the-group/test.mjs` | `pass 2` |

## What the test checks

| Test | Passes when |
|---|---|
| remove-group.sh checks cgroup.procs, removes with rmdir and stops nothing | no TODO, no `rm -r`, no `kill`, a `sudo rmdir "$group"` and a read of `cgroup.procs` |
| lnx-c21-report is gone | `removed.txt` says `group_exists=no`, and the folder does not exist |

The second test needs Linux. It saves `c21.p4.group_exists_flag` as 0.

## Runs on

WSL2 with systemd and a Linux virtual machine, with `sudo`. macOS: the first test runs, the second skips.
