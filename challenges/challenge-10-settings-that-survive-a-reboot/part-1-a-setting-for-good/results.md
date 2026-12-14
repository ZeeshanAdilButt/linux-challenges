# Reference run: challenge 10, part 1

**Constructed from the documented output format, not recorded. To be re-recorded on Ubuntu 24.04.** `sysctl` and `/proc/sys` need Linux, and the course author had no Linux machine. The user `amina` (UID 1000) on `amina-laptop`, WSL2 with Ubuntu 24.04, systemd 255 and kernel `6.6.87.2-microsoft-standard-WSL2`, is made up. The starting value, 62686, is a plausible result of the kernel's rule (1 percent of memory per watch, between 8,192 and 1,048,576) for a WSL2 machine with about 8 GB; yours will differ. The formats follow sysctl(8) and sysctl.d(5) of procps-ng 4.0.4 and systemd 255.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `node --test challenges/challenge-10-settings-that-survive-a-reboot/part-1-a-setting-for-good/test.mjs` | `✖ 90-lnx-c10.conf sets fs.inotify.max_user_watches = 2097152 as one key = value line` / ... / `ℹ pass 0` / `ℹ fail 5` | constructed; the first message: `This line is not a key = value pair: sysctl -w fs.inotify.max_user_watches=2097152. ...` |
| 2 | `mkdir -p sandbox/c10 && sysctl -n fs.inotify.max_user_watches \| tee sandbox/c10/old-max-user-watches.txt` | `62686` | constructed |
| 3 | `cat /proc/sys/fs/inotify/max_user_watches` | `62686` | constructed; the dots of the name are the slashes of the path |
| 4 | `sudo sysctl -w fs.inotify.max_user_watches=2097152` | `fs.inotify.max_user_watches = 2097152` | constructed; sysctl prints the setting it wrote |
| 5 | (edit the last line of `90-lnx-c10.conf` to `fs.inotify.max_user_watches = 2097152`) | (nothing) | |
| 6 | `sudo cp challenges/challenge-10-settings-that-survive-a-reboot/part-1-a-setting-for-good/90-lnx-c10.conf /etc/sysctl.d/` | (nothing) | constructed |
| 7 | `sudo sysctl --system \| grep -E 'lnx-c10\|max_user_watches'` | `* Applying /etc/sysctl.d/90-lnx-c10.conf ...` / `fs.inotify.max_user_watches = 2097152` | constructed; without the grep, sysctl prints one `* Applying` line per file, Ubuntu's own `10-*.conf` files first |
| 8 | `node --test challenges/challenge-10-settings-that-survive-a-reboot/part-1-a-setting-for-good/test.mjs` | five `✔` lines / `ℹ pass 5` / `ℹ fail 0` | constructed |
| 9 | (in Windows PowerShell: `wsl --shutdown`; 8 seconds later, open Ubuntu) `sysctl fs.inotify.max_user_watches` | `fs.inotify.max_user_watches = 2097152` | constructed; nobody ran `sysctl -w` in this boot |
| 10 | `journalctl -b -u systemd-sysctl.service --no-pager` | `Nov 15 21:40:12 amina-laptop systemd[1]: Starting systemd-sysctl.service - Apply Kernel Variables...` / `Nov 15 21:40:12 amina-laptop systemd[1]: Finished systemd-sysctl.service - Apply Kernel Variables.` | constructed; the service that read the file at boot |

Facts written by the test: `c10.p1.watches_count = 2097152`, `c10.p1.old_watches_count = 62686`.
