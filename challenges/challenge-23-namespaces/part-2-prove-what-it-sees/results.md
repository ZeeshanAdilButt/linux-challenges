# Reference run: challenge 23, part 2

Constructed, not recorded: the author had no Linux machine. The rows follow nsenter(1), ps(1) and namespaces(7), for the made-up user amina on WSL2 with Ubuntu 24.04, host `amina-laptop`, with the box from part 1 (PID 7345). To be re-recorded on Ubuntu 24.04.

| Command | Output | Note |
|---|---|---|
| `./prove.sh` (starter) | `box_hostname=amina-laptop` / `host_hostname=amina-laptop` / `box_procs=62` / `host_procs=62` / `pid1_inside=systemd` / `same_pid=no` / `same_uts=no` / `same_mnt=no` / `same_net=yes` / `lsns_uts=4026532309 7345 lnx-c23-box-init infinity` | both lists are your machine's; only the links are the box's |
| `./prove.sh` (fixed) | `box_hostname=lnx-c23-box` / `host_hostname=amina-laptop` / `box_procs=2` / `host_procs=62` / `pid1_inside=sleep` / `same_pid=no` / `same_uts=no` / `same_mnt=no` / `same_net=yes` / `lsns_uts=4026532309 7345 lnx-c23-box-init infinity` / `saved: sandbox/c23/p2/proof.txt` | |
| `cat sandbox/c23/p2/inside-ps.txt` | `    PID TTY          TIME CMD` / `      1 ?        00:00:00 sleep` / `      9 pts/1    00:00:00 ps` | the whole world of the box |
| `node --test challenges/challenge-23-namespaces/part-2-prove-what-it-sees/test.mjs` (repository root) | `✔ prove.sh runs ps in the box's PID and mount namespaces and hostname in its UTS namespace` / `✔ the box sees only itself and its own name, and shares your network` / `ℹ pass 2` | facts `c23.p2.box_procs_count` 2, `c23.p2.host_procs_count` 62 |
