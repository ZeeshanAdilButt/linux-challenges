# Challenge 23, part 1: start the box

A test program should not see the processes of the server it runs on, and it must never rename that server. In this part `start-box.sh` starts `box-init.sh` in the background as PID 1 of its own PID namespace, with its own `/proc` and its own hostname, `lnx-c23-box`. This is mission 1 of the desktop lab "Namespaces: a process in its own world".

## The idea

`unshare` starts a program in new namespaces, one flag each (chapter 15.2). `--pid` makes a PID namespace, and `--fork` makes the program a child of `unshare`, so it becomes PID 1 there. `--mount-proc` makes a mount namespace and mounts a fresh `/proc`, so `ps` inside reads the box's own numbers. `--uts` gives the box its own hostname. From outside, the box is an ordinary process with a normal PID; `NSpid:` in `/proc/PID/status` shows both numbers, the last one being its PID inside.

`box-init.sh` refuses to set the hostname unless the box has a UTS namespace of its own, so the starter's missing flags cannot rename your machine.

## Why sudo, and how to undo it

Making PID and UTS namespaces needs root, so the script runs `sudo unshare` and says why first. Reading another root process's namespace links also needs root, so it uses `sudo readlink` and `sudo nsenter`. The box keeps running in the background for part 2. `bash challenges/challenge-23-namespaces/undo.sh` stops it.

## Steps

| # | Do this | You should see |
|---|---|---|
| 1 | `bash challenges/challenge-23-namespaces/setup.sh` | `ok:` lines and your own namespace links |
| 2 | `cd challenges/challenge-23-namespaces/part-1-start-the-box && ./start-box.sh` | the starter: `box-init.sh: refusing to set the hostname ...`, then `the box did not start` |
| 3 | Fill in the `flags=` line | |
| 4 | `./start-box.sh` | `nspid=1`, `box_hostname=lnx-c23-box`, your own `host_hostname`, different `pid`, `uts` and `mnt` numbers, the same `net` number |
| 5 | `hostname` | your own machine's name |
| 6 | `sudo lsns -t pid` | a line for `lnx-c23-box-init infinity` with 1 process |
| 7 | `cd - && node --test challenges/challenge-23-namespaces/part-1-start-the-box/test.mjs` | `pass 2` |

## What the test checks

| Test | Passes when |
|---|---|
| start-box.sh asks unshare for a PID namespace with --fork, a fresh /proc and a UTS namespace | executable bash with no TODO, and the `flags=` line holds `--pid`, `--fork`, `--mount-proc` and `--uts` |
| the box is PID 1 in its own PID, UTS and mount namespaces, and shares your network | `start.txt` says `nspid=1`, `box_hostname=lnx-c23-box`, your hostname is not that, the `pid`, `uts` and `mnt` links differ and the `net` links match |

The second test needs Linux. It saves `c23.p1.nspid_number`.

## Runs on

WSL2 and a Linux virtual machine, with `sudo` and util-linux (Ubuntu 24.04 has it). A Codespace is not tested. macOS has no namespaces: the first test runs, the second skips.
