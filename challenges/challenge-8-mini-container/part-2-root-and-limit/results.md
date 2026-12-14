# Reference run: challenge 8, part 2

Constructed, not recorded, except where a row says recorded. The author had no Linux machine (research dossier, constraint 5), so these rows follow the documented output of `curl`, `sha256sum`, `tar`, the cgroup v2 files and the scripts in this part, with the made-up user amina (UID 1000) on WSL2 with Ubuntu 24.04 on an x86_64 laptop, host `amina-laptop`. To be re-recorded on Ubuntu 24.04. The Alpine tarball was not downloaded on the author's Mac; its size comes from the server's `content-length`, and the `.sha256` line below was downloaded and read on macOS 26.6 on 2026-11-15.

Run from `challenges/challenge-8-mini-container/part-2-root-and-limit`, unless the row says otherwise.

| Command | Output | Note |
|---|---|---|
| `./fetch-rootfs.sh` | `downloading alpine-minirootfs-3.24.4-x86_64.tar.gz` / (curl's progress) / `alpine-minirootfs-3.24.4-x86_64.tar.gz: OK` / `unpacked Alpine 3.24.4 into /home/amina/linux-challenges/sandbox/c8/rootfs` | the reference script: download, check, unpack |
| `cat ~/linux-challenges/sandbox/c8/download/alpine-minirootfs-3.24.4-x86_64.tar.gz.sha256` | `cdaa38cb8de3537967ee5b6c9b6cd00cc962da2b018e6eea48696bb274923012  alpine-minirootfs-3.24.4-x86_64.tar.gz` | recorded: the real file, downloaded on macOS; for aarch64 it starts `4b14c18f7e90` |
| `wc -c ~/linux-challenges/sandbox/c8/download/alpine-minirootfs-3.24.4-x86_64.tar.gz` | `3704088 /home/amina/linux-challenges/sandbox/c8/download/alpine-minirootfs-3.24.4-x86_64.tar.gz` | the size from the dossier, L22 |
| `./fetch-rootfs.sh` (a second time) | `already downloaded: alpine-minirootfs-3.24.4-x86_64.tar.gz (3704088 bytes)` / `alpine-minirootfs-3.24.4-x86_64.tar.gz: OK` / `already unpacked: Alpine 3.24.4 in /home/amina/linux-challenges/sandbox/c8/rootfs` | no second download, but always a second check |
| `./mini-container.sh` (starter, `make_cgroup` still a TODO) | `mini-container.sh: the cgroup /sys/fs/cgroup/lnx-c8-box does not exist. Write make_cgroup first.` | exit code 1; nothing was started |
| `./mini-container.sh` (cgroup written, no `umount -l` yet) | ... / `os=alpine 3.24.4` / `cgroup=0::/lnx-c8-box` / `memory_max=67108864` / `old_root_entries=21` / ... | the box runs on Alpine, but your machine's `/` is still mounted at `/old-root` with its 21 entries |
| `./mini-container.sh` (reference) | `sudo: making the cgroup /sys/fs/cgroup/lnx-c8-box needs root, because /sys/fs/cgroup belongs to root.` / `      Undo: sudo rmdir /sys/fs/cgroup/lnx-c8-box (when no process is in it), or bash toolkit/cleanup.sh 8` / `sudo: unshare needs root to make new PID, mount and UTS namespaces, and to mount the new root.` / `      Nothing to undo: the namespaces and their mounts end when the last process in the box ends.` / `hostname=lnx-c8-box` / `pid=1` / `pid_ns=pid:[4026532305]` / `uts_ns=uts:[4026532304]` / `mnt_ns=mnt:[4026532303]` / `net_ns=net:[4026531840]` / `procs=1` / `os=alpine 3.24.4` / `cgroup=0::/lnx-c8-box` / `memory_max=67108864` / `old_root_entries=0` / `ifaces=lo eth0` / `addrs=127.0.0.1/8 172.24.18.5/20` / `ping_host=3 packets transmitted, 0 packets received, 100% packet loss` / `saved: sandbox/c8/p2/box.txt (inside the box) and sandbox/c8/p2/host.txt (outside, as you)` | BusyBox's ping words its summary `packets received`; the network is still your machine's |
| `cat /sys/fs/cgroup/lnx-c8-box/memory.max` | `67108864` | 64 x 1024 x 1024, the same value `docker run --memory 64m` writes (Docker in Practice 2.4) |
| `cat /sys/fs/cgroup/lnx-c8-box/cgroup.procs` | (nothing) | the box has ended, so the cgroup is empty and `rmdir` could remove it |
| `tail -2 ~/linux-challenges/sandbox/c8/p2/host.txt` | `cgroup_memory_max=67108864` / `cgroup_oom_kill=0` | read from outside after the run |
| `./mini-container.sh shell`, then `cat /etc/alpine-release` | `3.24.4` | Alpine's BusyBox shell; the prompt is `/ #` |
| `ls /home; ls /old-root` | (nothing) | both empty: no file of amina's can be reached |
| `cat /proc/self/cgroup` | `0::/lnx-c8-box` | no cgroup namespace: the box sees its real place in your machine's tree |
| `node --test challenges/challenge-8-mini-container/part-2-root-and-limit/test.mjs` (repository root) | seven `✔` lines / `ℹ pass 7` / `ℹ fail 0` | facts: `c8.p2.download_bytes` 3704088, `c8.p2.memory_max_bytes` 67108864, `c8.p2.os_name` alpine 3.24.4, `c8.p2.oom_kill_count` 0 |

`bash tools/test-all.sh challenge-8-mini-container` on macOS 26.6, 2026-11-15 (recorded): starter `pass 1, fail 3, skipped 3`; reference `pass 4, fail 0, skipped 3`. The three checksum tests really ran on the Mac, with a fake download served from a `file://` folder.
