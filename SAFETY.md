# Safety rules

Your machine is the server in this course, so these six rules keep it safe. Every challenge README repeats a short form.

| # | Rule |
|---|---|
| 1 | Everything a challenge writes goes under `sandbox/` in this repository, or has a name that starts with `lnx-c<N>-`, where N is the challenge: a user, a group, a unit, a network namespace or link, an nftables table, a cgroup, a volume group, a folder under `/srv` or `/opt`, or a file in `/etc/sysctl.d`, `/etc/modprobe.d`, `/etc/sudoers.d` or `/usr/local/bin`. |
| 2 | Clean up with the challenge's own `undo.sh` when it has one, then `bash toolkit/cleanup.sh <N>`. Both remove only those names, and ask before anything that needs `sudo`. |
| 3 | Never run `rm -rf` on a path you have not printed first. Never `rm -rf /`, `~` or `*`. The tests use a guard that refuses any path outside `sandbox/`. |
| 4 | Use `sudo` only where a README says why. The README prints what the command changes and how to undo it. |
| 5 | Nothing touches a real server or account. Your own WSL2, virtual machine or Codespace is the server. |
| 6 | Check free disk first: `node toolkit/check-setup.mjs` stops you below 2 GB. |
