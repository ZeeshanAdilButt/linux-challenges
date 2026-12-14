# Reference run: challenge 5, part 3

**Constructed from the documented output format, not recorded. To be re-recorded on Ubuntu 24.04, on WSL2 and on a VM.** Same made-up machine as parts 1 and 2: user `amina` (UID 1000) on `amina-laptop`, WSL2 with Ubuntu 24.04 and systemd 255, UTC on 2026-11-15. After the restart, PIDs start low again: her user manager is `systemd[331]` and daftar-api is PID 362. The `Created symlink` line follows systemd 255; newer versions put the paths in quotes.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `node --test challenges/challenge-5-a-service/part-3-survive-a-reboot/test.mjs` | `✖ lnx-c5-daftar.service is enabled, so it starts when your service manager starts` / `✖ lingering is on for amina, so your services start at boot, before you log in` / `✖ the machine has restarted since you enabled the unit` / `✔ after the restart, daftar-api came back by itself and answers /health` / `ℹ pass 1` / `ℹ fail 3` | constructed; the service still runs from part 2 |
| 2 | `systemctl --user enable lnx-c5-daftar.service` | `Created symlink /home/amina/.config/systemd/user/default.target.wants/lnx-c5-daftar.service → /home/amina/.config/systemd/user/lnx-c5-daftar.service.` | constructed; one link, from `WantedBy=default.target` |
| 3 | `loginctl enable-linger` | (nothing) | constructed; no password asked |
| 4 | `loginctl show-user amina -p Linger` | `Linger=yes` | constructed |
| 5 | `systemctl --user is-enabled lnx-c5-daftar.service` | `enabled` | constructed |
| 6 | in Windows PowerShell: `wsl --shutdown`, then about 8 seconds later, open Ubuntu | (the Ubuntu window closed; a new one opens) | constructed |
| 7 | `systemctl --user status lnx-c5-daftar.service --no-pager \| tee challenges/challenge-5-a-service/part-3-survive-a-reboot/status-after-restart.txt` | `● lnx-c5-daftar.service - daftar-api, the notes app of challenge 5` / `     Loaded: loaded (/home/amina/.config/systemd/user/lnx-c5-daftar.service; enabled; preset: enabled)` / `     Active: active (running) since Sun 2026-11-15 20:56:17 UTC; 41s ago` / `   Main PID: 362 (node)` / ... / `Nov 15 20:56:17 amina-laptop systemd[331]: Started lnx-c5-daftar.service - daftar-api, the notes app of challenge 5.` / `Nov 15 20:56:17 amina-laptop node[362]: daftar-api 1.0.0 listening on 127.0.0.1:3005 (pid 362)` | constructed; now `enabled`, and nobody started it by hand |
| 8 | `uptime -s` | `2026-11-15 20:56:14` | constructed; three seconds before the service started |
| 9 | `curl -s localhost:3005/health` | `ok` | constructed |
| 10 | `node --test challenges/challenge-5-a-service/part-3-survive-a-reboot/test.mjs` | four `✔` lines / `ℹ pass 4` / `ℹ fail 0` | constructed |

Facts written by the test: `c5.p3.enabled_text = enabled`, `c5.p3.linger_text = yes`, `c5.p3.up_after_boot_s = 3.2`.

On a VM the same steps hold with `sudo reboot` in step 6, and the service starts at boot before anyone logs in. On WSL2 the Linux side boots only when Ubuntu is opened, so "at boot" means when you open it.
