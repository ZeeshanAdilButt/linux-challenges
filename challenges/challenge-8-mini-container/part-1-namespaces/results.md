# Reference run: challenge 8, part 1

Constructed, not recorded. The author had no Linux machine (research dossier, constraint 5), so every row below follows the documented output of `unshare`, `readlink /proc/<pid>/ns/*` and the scripts in this part, with the made-up user amina (UID 1000) on WSL2 with Ubuntu 24.04, host `amina-laptop`. To be re-recorded on Ubuntu 24.04. The namespace numbers of your machine's own namespaces (4026531836 for pid, 4026531838 for uts) are the fixed numbers Linux gives the first namespaces; the new ones will differ on every run.

Run from `challenges/challenge-8-mini-container/part-1-namespaces`, unless the row says otherwise.

| Command | Output | Note |
|---|---|---|
| `node --test challenges/challenge-8-mini-container/part-1-namespaces/test.mjs` (repository root) | `ℹ pass 0` / `ℹ fail 4` | the starter: no results yet, and the flags line has only `--fork` |
| `./mini-container.sh` (starter) | `sudo: unshare needs root to make new PID, mount and UTS namespaces.` / `      Nothing to undo: the namespaces end when the last process in the box ends.` / `[sudo] password for amina:` / `mini-container.sh: refusing to set the hostname, because the box shares your machine's UTS namespace (uts:[4026531838]). Add --uts to the flags.` | with `--fork` alone the box is in all of your machine's namespaces; the guard stops it before `hostname` runs; exit code 3 |
| `./mini-container.sh` (flags `--pid --fork --mount --uts --mount-proc`) | `sudo: unshare needs root ...` (two lines) / `hostname=lnx-c8-box` / `pid=1` / `pid_ns=pid:[4026532301]` / `uts_ns=uts:[4026532300]` / `mnt_ns=mnt:[4026532299]` / `net_ns=net:[4026531840]` / `procs=1` / `os=ubuntu 24.04` / `cgroup=0::/user.slice/user-1000.slice/session-2.scope` / `memory_max=none` / `ifaces=lo eth0` / `addrs=127.0.0.1/8 172.24.18.5/20` / `ping_host=3 packets transmitted, 0 received, 100% packet loss, time 2046ms` / `saved: sandbox/c8/p1/box.txt (inside the box) and sandbox/c8/p1/host.txt (outside, as you)` | sudo remembered the password; three new namespaces; the network is still your machine's, and nothing answers at 10.88.0.1 yet |
| `cat ~/linux-challenges/sandbox/c8/p1/host.txt` | `hostname=amina-laptop` / `pid=2934` / `pid_ns=pid:[4026531836]` / `uts_ns=uts:[4026531838]` / `mnt_ns=mnt:[4026531841]` / `net_ns=net:[4026531840]` / `procs=58` / `os=ubuntu 24.04` / ... | your machine's view; `net_ns` is the same number as in the box |
| `./mini-container.sh shell`, then `hostname` | `lnx-c8-box` | the prompt is `root@lnx-c8-box:...#` |
| `echo $$` | `1` | the shell is PID 1 |
| `ps` | `    PID TTY          TIME CMD` / `      1 pts/0    00:00:00 bash` / `      9 pts/0    00:00:00 ps` | only two processes in this PID namespace |
| `ls /home` | `amina` | no root of its own yet: part 2 |
| `exit`, then `hostname` | `amina-laptop` | your machine kept its name |
| `node --test challenges/challenge-8-mini-container/part-1-namespaces/test.mjs` (repository root) | `✔ mini-container.sh is a bash script that asks unshare for the four namespace flags` / `✔ inside the box the hostname is lnx-c8-box, and your machine kept its own` / `✔ the box's first program is PID 1, in a PID namespace of its own` / `✔ the box's own /proc lists only the box's processes` / `ℹ pass 4` / `ℹ fail 0` | facts: `c8.p1.box_pid_number` 1, `c8.p1.box_procs_count` 1, `c8.p1.host_procs_count` 58 |

`bash tools/test-all.sh challenge-8-mini-container` on macOS 26.6, 2026-11-15 (recorded): starter `pass 0, fail 1, skipped 3`; reference `pass 1, fail 0, skipped 3`. The three Linux tests passed against the constructed files above in a scratch copy with the Linux skip switched off (see NOTES.md).
