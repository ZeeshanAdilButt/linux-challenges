# Challenge 8, part 2: root and limit

The box from part 1 has its own PID 1 and its own hostname, but `ls /home` inside it still shows your files, and nothing stops it from eating all your memory. Hiding is not limiting. In this part the box gets a root file system of its own, Alpine Linux, and a cgroup that caps its memory at 64 MiB. That is the difference between a box that looks private and a box that cannot hurt the rest of the machine.

## The idea

A **root file system** is the folder tree a process sees as `/`. Alpine publishes a small one, the mini root filesystem, as a tarball: 3,704,088 bytes for x86_64 and 4,029,843 bytes for aarch64 (research dossier, L22). `fetch-rootfs.sh` downloads it once, checks it against its `.sha256` file, and unpacks it into `sandbox/c8/rootfs`. A file you run as root should never be trusted without that check, so the script refuses to unpack when the check fails or the `.sha256` file is missing.

The inside half then swaps roots with `pivot_root`. It bind mounts the Alpine folder onto itself, because `pivot_root` needs a mount point, then makes it `/` and moves your machine's root to `/old-root`. One more line, `umount -l /old-root`, detaches your machine's root from the box, so none of your files can be reached. `chroot` only changes where path names start, and chroot(2) says chroot is not intended for security; chapter 15.4 shows the difference.

A **cgroup** is a folder under `/sys/fs/cgroup` whose files hold the limits and counters of the processes in it. The script makes `/sys/fs/cgroup/lnx-c8-box`, writes `67108864` (64 x 1024 x 1024) into `memory.max` and `0` into `memory.swap.max`, and puts the box into it by writing a PID into `cgroup.procs`. Every process the box starts inherits the cgroup.

## Why sudo, and how to undo it

| sudo step | Why it needs root | Undo |
|---|---|---|
| `sudo mkdir -p /sys/fs/cgroup/lnx-c8-box`, `sudo tee .../memory.max` and `.../memory.swap.max` | `/sys/fs/cgroup` belongs to root | `sudo rmdir /sys/fs/cgroup/lnx-c8-box` when no process is in it, or `bash toolkit/cleanup.sh 8` |
| `sudo sh -c 'echo $$ > .../cgroup.procs && ... exec "$@"'` | only root may move a process into that cgroup | nothing: the box leaves the cgroup when it ends |
| `sudo unshare ...` and the mounts of the inside half | new namespaces and mounts need root | nothing: the mounts live in the box's mount namespace and end with it |

`fetch-rootfs.sh` needs no sudo. It unpacks the tarball as you, so every file in `sandbox/c8` stays yours, and the inside half keeps `/dev` and `/tmp` in memory, so the box does not write root's files into your sandbox.

## Steps

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-8-mini-container/part-2-root-and-limit/test.mjs` | `pass 1`, `fail 6` on Linux (`pass 1`, `fail 3`, `skipped 3` on macOS) |
| 2 | `cd challenges/challenge-8-mini-container/part-2-root-and-limit` | |
| 3 | Write the check in `fetch-rootfs.sh` where the TODO is: download `$file.sha256`, check that it names `$file`, run `sha256sum -c` in the download folder, and `fail` when anything is wrong | |
| 4 | `./fetch-rootfs.sh` | `downloading alpine-minirootfs-3.24.4-x86_64.tar.gz`, curl's progress, `alpine-minirootfs-3.24.4-x86_64.tar.gz: OK`, `unpacked Alpine 3.24.4 into .../sandbox/c8/rootfs` (`aarch64` on an Arm machine) |
| 5 | `cat ~/linux-challenges/sandbox/c8/download/*.sha256` | one line: 64 hexadecimal characters, two spaces and the file name |
| 6 | Write `make_cgroup` where the TODO is, then add `umount -l /old-root` after `mount -t proc proc /proc` in the inside half | |
| 7 | `./mini-container.sh` | the `sudo:` lines with their undo, then `hostname=lnx-c8-box`, `pid=1`, `os=alpine 3.24.4`, `cgroup=0::/lnx-c8-box`, `memory_max=67108864`, `old_root_entries=0`, and `saved: ...` |
| 8 | `cat /sys/fs/cgroup/lnx-c8-box/memory.max` | `67108864`, read from outside |
| 9 | `./mini-container.sh shell`, then `cat /etc/os-release`, `ls /home`, `ls /old-root`, `exit` | Alpine's `NAME="Alpine Linux"`, an empty `/home`, and an empty `/old-root` |
| 10 | `cd ~/linux-challenges && node --test challenges/challenge-8-mini-container/part-2-root-and-limit/test.mjs` | `pass 7`, `fail 0` |

To see the starter's fault in step 6 first, run `./mini-container.sh` before you add the `umount` line: the probe prints `old_root_entries=` with the number of entries in your machine's `/`, because the old root is still mounted inside the box.

## What the test checks

| Test | Passes when |
|---|---|
| refuses a download that does not match its .sha256 file | with a fake download in `sandbox/c8/test-fetch` and a wrong checksum, the script exits non-zero and unpacks nothing |
| refuses to unpack when there is no .sha256 file | the same, with the `.sha256` file missing |
| unpacks a download that matches | with the right checksum, `rootfs/etc/alpine-release` exists |
| no TODO left, pivot_root, umount -l and 64 MiB | the script is executable, `bash -n` accepts it, and it holds `pivot_root . old-root`, `umount -l /old-root` and `67108864` |
| the download is the real Alpine 3.24.4 file | the file in `sandbox/c8/download` has 3,704,088 bytes (x86_64) or 4,029,843 bytes (aarch64) |
| / is Alpine and your machine's root is gone | `box.txt` says `os=alpine 3.24.4`, `old_root_entries=0`, `hostname=lnx-c8-box` and `pid=1` |
| in the cgroup lnx-c8-box, limit 64 MiB | `box.txt` says `cgroup=0::/lnx-c8-box` and `memory_max=67108864`, and `host.txt` says `cgroup_memory_max=67108864` |

The first four tests run anywhere, macOS included; they never download anything. The other three read the files your own run saved, so they need Linux.

## Where each number comes from

The two sizes are the `content-length` of Alpine's files, read on 2026-11-15 (research dossier, L22). `memory_max` inside the box is `/sys/fs/cgroup/memory.max`, where the inside half bind mounts the box's own cgroup folder read-only; `cgroup_memory_max` is the same file read from outside after the run. `cgroup` is `/proc/self/cgroup`. `old_root_entries` counts the names in `/old-root`. The test saves `c8.p2.download_bytes`, `c8.p2.os_name`, `c8.p2.memory_max_bytes` (67108864) and `c8.p2.oom_kill_count`, the `oom_kill` line of `memory.events` after the run (0 in the reference run, because the probe uses little memory).

## Runs on

WSL2 and a Linux virtual machine with cgroup v2 (`node toolkit/check-setup.mjs` says `Cgroup version v2`), `sudo` and about 10 MB free. A Codespace is not tested: use the recorded run in chapter 15.5. On macOS the first four tests run and the rest skip. If `mini-container.sh` says the memory controller is not on, its message gives the one command that turns it on until the next restart.
