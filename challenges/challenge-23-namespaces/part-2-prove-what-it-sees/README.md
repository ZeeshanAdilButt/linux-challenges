# Challenge 23, part 2: prove what the box sees

Saying "it runs in its own namespace" is a claim. Proof is a list of what the box can see, taken from inside it, next to the same list from your machine. In this part `prove.sh` runs `ps -e` and `hostname` inside the running box with `nsenter`, and compares the box's namespace links with your own. This is mission 2 of the desktop lab "Namespaces: a process in its own world", with mission 3, reading two links, folded in.

## The idea

`nsenter` runs a command in the namespaces of a process that already exists: `-t PID` names the process, and `-p`, `-m`, `-u` and `-n` pick the PID, mount, UTS and network namespaces. `ps` reads `/proc`, so to list the box's processes it needs the box's mount namespace, where the box's own `/proc` is mounted, and not only its PID namespace. Two processes share a namespace when `readlink /proc/PID/ns/TYPE` prints the same number for both (chapter 15.2).

The starter runs `ps -e` and `hostname` on your machine, the planted fault, so it proves nothing about the box.

## Why sudo

The box runs as root, so joining its namespaces and reading its links needs `sudo`. The script only reads.

## Steps

| # | Do this | You should see |
|---|---|---|
| 1 | `cd challenges/challenge-23-namespaces/part-2-prove-what-it-sees && ./prove.sh` | the starter: `box_hostname=` your own name, and `box_procs` the same as `host_procs` |
| 2 | Fill in the two TODO lines | |
| 3 | `./prove.sh` | `box_hostname=lnx-c23-box`, `box_procs=2`, `pid1_inside=sleep`, `same_pid=no`, `same_uts=no`, `same_mnt=no`, `same_net=yes` |
| 4 | `cat ~/linux-challenges/sandbox/c23/p2/inside-ps.txt` | `sleep` as PID 1 and `ps` itself |
| 5 | `cd - && node --test challenges/challenge-23-namespaces/part-2-prove-what-it-sees/test.mjs` | `pass 2` |

## What the test checks

| Test | Passes when |
|---|---|
| prove.sh runs ps in the box's PID and mount namespaces and hostname in its UTS namespace | no TODO, `nsenter -t "$pid" -p -m ps -e` and `box_hostname=$(sudo nsenter -t "$pid" -u hostname)`, and no `kill`, `unshare` or `ip netns add` |
| the box sees only itself and its own name, and shares your network | `proof.txt` has `box_hostname=lnx-c23-box`, 3 processes or fewer inside and more outside, `pid1_inside=sleep`, `same_pid`, `same_uts` and `same_mnt` of `no`, and `same_net=yes` |

The second test needs Linux. It saves `c23.p2.box_procs_count` and `c23.p2.host_procs_count`.

## Where each number comes from

`box_procs` and `host_procs` count the lines of `ps -e` without its header. Inside, the list holds `sleep`, which `box-init.sh` became, and the `ps` that `nsenter` started. `same_net=yes` is the gap part 3 closes: the box can still open a port that clashes with one of yours.

## Runs on

WSL2 and a Linux virtual machine, with `sudo`. macOS: the first test runs, the second skips.
