# Reference run: challenge 23, part 1

Constructed, not recorded: the author had no Linux machine. The rows follow unshare(1), namespaces(7) and the `NSpid:` field of proc(5), for the made-up user amina (UID 1000) on WSL2 with Ubuntu 24.04, host `amina-laptop`. 4026531836, 4026531838, 4026531841 and 4026531840 are the numbers Linux gives the first pid, uts, mnt and net namespaces; new ones differ on every run. To be re-recorded on Ubuntu 24.04.

| Command | Output | Note |
|---|---|---|
| `./start-box.sh` (starter) | `sudo: unshare needs root ...` / `[sudo] password for amina:` / `start-box.sh: the box did not start. unshare said:` / `box-init.sh: refusing to set the hostname, because the box shares your machine's UTS namespace (uts:[4026531838]). Add --uts to the flags.` | exit code 3; nothing renamed |
| `./start-box.sh` (fixed) | `box_pid=7345` / `nspid=1` / `host_hostname=amina-laptop` / `box_hostname=lnx-c23-box` / `box_pid_ns=pid:[4026532310]` / `host_pid_ns=pid:[4026531836]` / `box_uts_ns=uts:[4026532309]` / `host_uts_ns=uts:[4026531838]` / `box_mnt_ns=mnt:[4026532308]` / `host_mnt_ns=mnt:[4026531841]` / `box_net_ns=net:[4026531840]` / `host_net_ns=net:[4026531840]` / `saved: sandbox/c23/p1/start.txt; the box runs in the background, PID 7345` | PID 7345 outside, PID 1 inside |
| `hostname` | `amina-laptop` | |
| `sudo lsns -t pid` | `        NS TYPE NPROCS   PID USER  COMMAND` / `4026531836 pid      61     1 root  /sbin/init` / `4026532310 pid       1  7345 root  lnx-c23-box-init infinity` | the box's PID namespace holds one process |
| `node --test challenges/challenge-23-namespaces/part-1-start-the-box/test.mjs` (repository root) | `✔ start-box.sh asks unshare for a PID namespace with --fork, a fresh /proc and a UTS namespace` / `✔ the box is PID 1 in its own PID, UTS and mount namespaces, and shares your network` / `ℹ pass 2` | fact `c23.p1.nspid_number` 1 |
