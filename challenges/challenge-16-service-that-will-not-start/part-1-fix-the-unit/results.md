# Run: challenge 16

Constructed from the documented output formats (systemctl(1), systemd.exec(5) for the exit codes, journalctl(1)), not recorded, for the made-up user `amina` (UID 1000) on `amina-laptop`. To be re-recorded on Ubuntu 24.04. Only the last row was run on this Mac: `bash tools/test-all.sh challenge-16-service-that-will-not-start` on macOS 26.6 with Node.js 26.4.0 on 2026-11-15.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `sudo bash P/setup.sh` | `installed /etc/systemd/system/lnx-c16-notes.service, /opt/lnx-c16-notes and /etc/lnx-c16-notes.conf` / `lnx-c16-notes.service is failed. Read why with: systemctl status lnx-c16-notes.service` | constructed |
| 2 | `systemctl show -p ExecMainStatus --value lnx-c16-notes.service` | `217` | constructed: no user `lnx-c16-notes` |
| 3 | `sudo useradd --system --no-create-home --shell /usr/sbin/nologin lnx-c16-notes; sudo systemctl restart lnx-c16-notes.service; systemctl show -p ExecMainStatus --value lnx-c16-notes.service` | an error from `systemctl restart` on stderr, then `203` | constructed: the program has no x |
| 4 | `sudo chmod 755 /opt/lnx-c16-notes/notes-server; sudo systemctl restart lnx-c16-notes.service; journalctl -u lnx-c16-notes.service -n 1 -o cat` | `notes-server: cannot read /etc/lnx-c16-notes.conf as user lnx-c16-notes` | constructed: the line the script prints |
| 5 | `sudo chgrp lnx-c16-notes /etc/lnx-c16-notes.conf; sudo chmod 640 /etc/lnx-c16-notes.conf; sudo systemctl restart lnx-c16-notes.service; systemctl is-active lnx-c16-notes.service` | `active` | constructed |
| 6 | `curl -s 127.0.0.1:3166` | `<h1>lnx-c16 notes</h1>` | the page setup.sh wrote |
| 7 | `systemctl is-enabled lnx-c16-notes.service` | `static` | constructed: no `[Install]` section |
| 8 | after `[Install]`, `sudo systemctl daemon-reload` and `sudo systemctl enable lnx-c16-notes.service`: `systemctl is-enabled lnx-c16-notes.service` | `enabled` | constructed |
| 9 | `bash tools/test-all.sh challenge-16-service-that-will-not-start` (macOS) | `starter: ℹ pass 1 ℹ fail 1 ℹ skipped 5   reference: ℹ pass 2 ℹ fail 0 ℹ skipped 5` | recorded on this Mac |

`P` is `challenges/challenge-16-service-that-will-not-start/part-1-fix-the-unit`. In row 3, the wording of the error from `systemctl restart` is not given here, because it varies between systemd versions.
