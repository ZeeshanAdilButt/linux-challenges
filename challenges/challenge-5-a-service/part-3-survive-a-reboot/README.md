# Challenge 5, part 3: survive a reboot

This is the problem chapter 8.1 started with: the machine restarted overnight, and the app was gone. A service you started with `systemctl start` is gone after a restart too, because start means now, not every time. Two settings make it come back by itself. `enable` tells your service manager to start it every time the manager starts. **Lingering** tells the machine to start your user's service manager at boot, even when nobody logs in. Then you restart the machine and check.

## The idea

`systemctl --user enable lnx-c5-daftar.service` reads the `[Install]` section and creates one link: `~/.config/systemd/user/default.target.wants/lnx-c5-daftar.service`, pointing at your unit (systemd.unit(5), systemctl(1)). `default.target` is what your user's service manager starts, so every unit linked there starts with it. `disable` removes the link. Neither starts nor stops the service now; `enable --now` does both at once.

Your user's service manager normally runs only while you are logged in. `loginctl enable-linger` changes that: "a user manager is spawned for the user at boot and kept around after logouts" (loginctl(1)). Without it, daftar-api would wait until you log in.

Does it need `sudo`? With no user name, `loginctl enable-linger` asks for your own user. On Ubuntu 24.04, systemd 255's policy lets a user turn on lingering for themselves without a password (the `set-self-linger` action, `allow_any` set to `yes`). If your machine says `Access denied`, often because the policy service, polkit, is not installed, use `sudo loginctl enable-linger "$USER"`. It changes one setting for your user and nothing else, and `loginctl disable-linger` undoes it.

A unit for the whole machine is the other way: put the file in `/etc/systemd/system/` with `sudo`, add `User=` and `WantedBy=multi-user.target`, and use `sudo systemctl enable`. It needs no lingering, but every step needs root. This challenge stays with the user unit.

## A restart on WSL2

WSL2 is a small virtual machine that Windows starts when you open Ubuntu or run `wsl`. A restart of it is `wsl --shutdown` in Windows PowerShell, then opening Ubuntu again: that boots the Linux side from the start. Two things are different from a VM:

- WSL2 does not start when Windows starts. After a Windows restart, nothing runs on the Linux side until you open Ubuntu or run `wsl`, so your service comes back then, not at the moment Windows boots.
- "systemd services will NOT keep your WSL instance alive" (Microsoft Learn, "Use systemd to manage Linux services with WSL"). If you close every Ubuntu window, WSL may stop, and daftar-api stops with it.

On a virtual machine, `sudo reboot` restarts it, and your service starts at boot without anyone logging in.

## Steps

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-5-a-service/part-3-survive-a-reboot/test.mjs` | `pass 1`, `fail 3`: only the last test passes, because the service still runs from part 2 |
| 2 | `systemctl --user enable lnx-c5-daftar.service` | `Created symlink /home/amina/.config/systemd/user/default.target.wants/lnx-c5-daftar.service → /home/amina/.config/systemd/user/lnx-c5-daftar.service.` with your name |
| 3 | `loginctl enable-linger` then `loginctl show-user "$USER" -p Linger` | nothing, then `Linger=yes`. If the first says `Access denied`, use `sudo loginctl enable-linger "$USER"` |
| 4 | `systemctl --user is-enabled lnx-c5-daftar.service` | `enabled` |
| 5 | Restart the machine. VM: `sudo reboot`. WSL2: in Windows PowerShell, `wsl --shutdown`, wait about 8 seconds, then open Ubuntu | your connection or window closes |
| 6 | `systemctl --user status lnx-c5-daftar.service --no-pager \| tee challenges/challenge-5-a-service/part-3-survive-a-reboot/status-after-restart.txt` | `Active: active (running) since` a time a few seconds after the boot, and `enabled` in the `Loaded:` line; `tee` also saves it for the gate |
| 7 | `uptime -s` | the time the machine started, just before the time in step 6 |
| 8 | `curl -s localhost:3005/health` | `ok` |
| 9 | `node --test challenges/challenge-5-a-service/part-3-survive-a-reboot/test.mjs` | `pass 4`, `fail 0` |

Commit `status-after-restart.txt` with your work: the gate in chapter 8.10 asks for it.

## What the test checks

| Test | Checks |
|---|---|
| enabled | `systemctl --user is-enabled` prints `enabled`, and the link in `default.target.wants` exists |
| lingering | `loginctl show-user <you> -p Linger` prints `Linger=yes` |
| restarted | the machine's boot time (`btime` in `/proc/stat`) is later than the moment you enabled the unit (the time of the link) |
| came back | the unit is `active` and `/health` answers 200 |

A test cannot restart your machine, so the third test checks that you did, after you enabled the unit. The test never turns lingering on or off and never calls `sudo`.

## Where each number comes from

`c5.p3.enabled_text` is the answer of `is-enabled` (`enabled`). `c5.p3.linger_text` is the `Linger` value (`yes`). `c5.p3.up_after_boot_s` is how many seconds after boot the current run of the service started, from `ActiveEnterTimestampMonotonic`. It stays small only if you have not restarted the service since the boot.

## Clean up when you are done

`bash toolkit/cleanup.sh 5` stops the unit and removes its file, but not the link that `enable` made. So disable it first:

```bash
systemctl --user disable --now lnx-c5-daftar.service
bash toolkit/cleanup.sh 5
loginctl disable-linger
```

Run the last line only if you do not want any user service to start at boot.

## Runs on

WSL2 with systemd on, and a Linux virtual machine. The test skips on macOS and in a Codespace.
