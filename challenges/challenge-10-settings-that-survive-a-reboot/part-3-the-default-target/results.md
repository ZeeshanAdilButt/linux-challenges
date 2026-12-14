# Reference run: challenge 10, part 3

**Constructed from the documented output format, not recorded. To be re-recorded on Ubuntu 24.04.** systemd needs Linux, and the course author had no Linux machine. The user `amina` (UID 1000) on `amina-laptop`, WSL2 with Ubuntu 24.04 and systemd 255, is made up. That the default target there is `multi-user.target` follows chapter 8.5 and is not verified (systemd's built-in default, used when no link exists, is `graphical.target`, systemd.special(7)). The unit names in `blame` and the times are made up. systemctl prints the paths in its `Removed` line in double quotes; they are shown here in single quotes. The formats follow systemctl(1) and systemd-analyze(1) of systemd 255.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `node --test challenges/challenge-10-settings-that-survive-a-reboot/part-3-the-default-target/test.mjs` | `✖ you saved the default target before you changed it` / ... / `ℹ pass 0` / `ℹ fail 4` | constructed |
| 2 | `mkdir -p sandbox/c10 && systemctl get-default \| tee sandbox/c10/default-before.txt` | `multi-user.target` | constructed |
| 3 | `sudo systemctl set-default graphical.target` | `Removed '/etc/systemd/system/default.target'.` / `Created symlink /etc/systemd/system/default.target → /usr/lib/systemd/system/graphical.target.` | constructed |
| 4 | `systemctl get-default \| tee sandbox/c10/default-changed.txt` | `graphical.target` | constructed |
| 5 | `readlink /etc/systemd/system/default.target` | `/usr/lib/systemd/system/graphical.target` | constructed |
| 6 | `sudo systemctl set-default "$(cat sandbox/c10/default-before.txt)"` | `Removed '/etc/systemd/system/default.target'.` / `Created symlink /etc/systemd/system/default.target → /usr/lib/systemd/system/multi-user.target.` | constructed |
| 7 | `systemctl get-default` | `multi-user.target` | constructed |
| 8 | `bash challenges/challenge-10-settings-that-survive-a-reboot/part-3-the-default-target/boot-report.sh \| head -n 4` | `default_target=#  SPDX-License-Identifier: LGPL-2.1-or-later` / `#` / `#  This file is part of systemd.` / `#` | constructed; the starter: cat printed the unit file behind the link |
| 9 | `systemd-analyze` | `Startup finished in 2.314s (userspace)` / `multi-user.target reached after 2.297s in userspace` | constructed; on WSL2 only userspace is shown |
| 10 | `systemd-analyze blame --no-pager \| head -n 3` | `          1.802s snapd.seeded.service` / `           987ms snapd.service` / `           412ms systemd-journal-flush.service` | constructed |
| 11 | (fix `boot-report.sh`), then `bash challenges/challenge-10-settings-that-survive-a-reboot/part-3-the-default-target/boot-report.sh` | `default_target=multi-user.target` / `userspace_ms=2314` / `slowest_unit=snapd.seeded.service` | constructed |
| 12 | `node --test challenges/challenge-10-settings-that-survive-a-reboot/part-3-the-default-target/test.mjs` | four `✔` lines / `ℹ pass 4` / `ℹ fail 0` | constructed |

Facts written by the test: `c10.p3.default_target_text = multi-user.target`, `c10.p3.userspace_ms = 2314`, `c10.p3.slowest_unit_text = snapd.seeded.service`.
