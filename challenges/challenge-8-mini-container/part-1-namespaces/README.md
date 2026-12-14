# Challenge 8, part 1: namespaces

Two apps on one machine see the same list of processes, the same hostname and the same mounts. That is why one of them can find, signal or confuse the other. A container starts by changing what a process can see. In this part, `mini-container.sh` starts a box whose first program believes it is process 1 on a machine called `lnx-c8-box`, with a `/proc` that shows nothing of yours.

## The idea

A **namespace** wraps one kind of thing the kernel shares, such as the list of process IDs or the hostname, so that the processes inside get a private copy. `unshare` starts a program in new namespaces. Four flags do the work in this part: `--pid` makes a new PID namespace, `--fork` makes the program a child of `unshare`, so that it is the first process inside, `--uts` gives the box a hostname of its own, and `--mount-proc` mounts a fresh `/proc` for the new PID namespace, in a new mount namespace (`--mount`). Every process has links in `/proc/<pid>/ns/`, and two processes share a namespace when the numbers in their links match.

The script has two halves. The outside half runs as you. It starts the same file again with `--inside`, as root, in the new namespaces. The inside half sets the hostname and then runs `probe.sh`, which prints what it can see. The outside half also runs `probe.sh` as you, so you get two files to compare: `box.txt` and `host.txt`.

## Why sudo, and how to undo it

Making a PID or UTS namespace needs root, so the script runs `sudo unshare` once and prints why first. Nothing is left behind: the namespaces end when the last process in the box ends. The inside half refuses to set the hostname unless the box has its own UTS namespace, so a missing flag can never rename your real machine. You may try the flags without sudo with `unshare --user --map-root-user ...` (chapter 15.2), but the challenge itself uses sudo, because parts 2 and 3 need real root.

## Steps

Run the commands from the root of your repository, `~/linux-challenges`, unless a step says otherwise.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-8-mini-container/part-1-namespaces/test.mjs` | `fail 4` on Linux (`fail 1`, `skipped 3` on macOS) |
| 2 | `cd challenges/challenge-8-mini-container/part-1-namespaces` | |
| 3 | `./mini-container.sh` | two `sudo:` lines, your password prompt, then `refusing to set the hostname, because the box shares your machine's UTS namespace` |
| 4 | Edit the `flags=(...)` line: add `--pid`, `--mount`, `--uts` and `--mount-proc` next to `--fork` | |
| 5 | `./mini-container.sh` | the box's lines, starting `hostname=lnx-c8-box` and `pid=1`, then `saved: ...` |
| 6 | `cat ~/linux-challenges/sandbox/c8/p1/host.txt` | your machine's view: your hostname, your PID, many processes |
| 7 | `./mini-container.sh shell`, then `hostname`, `echo $$`, `ps`, `exit` | `lnx-c8-box`, `1`, and a `ps` that lists two processes, `bash` as PID 1 and `ps`; `exit` brings you back |
| 8 | `hostname` | your own hostname, unchanged |
| 9 | `cd ~/linux-challenges && node --test challenges/challenge-8-mini-container/part-1-namespaces/test.mjs` | `pass 4`, `fail 0` |

In step 7, try one more command before `exit`: `ls /home`. You still see your own files, because the box has no root of its own yet. Part 2 changes that.

## What the test checks

| Test | Passes when |
|---|---|
| a bash script that asks unshare for the four namespace flags | the first line is `#!/usr/bin/env bash`, the file is executable, `bash -n` accepts it, and the `flags=` line holds `--pid`, `--fork`, `--uts` and `--mount-proc` |
| the hostname is lnx-c8-box, and your machine kept its own | `box.txt` says `hostname=lnx-c8-box`, `host.txt` does not, and the two `uts_ns` links differ |
| the first program is PID 1, in a PID namespace of its own | `box.txt` says `pid=1`, and its `pid_ns` and `mnt_ns` differ from `host.txt` |
| the box's own /proc lists only the box's processes | `box.txt` has fewer than 10 processes, and fewer than `host.txt` |

The first test runs anywhere. The other three read the files your own run saved, so they need Linux and skip on macOS.

## Where each number comes from

`probe.sh` prints every number. `pid` is `$$`, the shell's own PID. `procs` counts the folders with a number as name in `/proc`, without starting a new process to do it. `pid_ns`, `uts_ns` and `mnt_ns` are `readlink /proc/self/ns/<type>`. The test saves `c8.p1.hostname_name`, `c8.p1.box_pid_number` (1), `c8.p1.box_procs_count` (1 in the reference run) and `c8.p1.host_procs_count`.

## Runs on

WSL2 and a Linux virtual machine, with `sudo`. A Codespace is not tested for namespaces (research dossier, open question 1): use the recorded run in chapter 15.5. macOS has no namespaces: the first test runs, and the rest skip.
