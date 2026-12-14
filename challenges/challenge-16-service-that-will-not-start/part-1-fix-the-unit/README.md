# Challenge 16: the service that will not start

A friend's notes service ran yesterday. Today `systemctl start` fails, and a forum says "just run it with sudo and nohup". That would start it once, as root, with nobody to restart it and nothing at boot. This challenge gives you a system service that fails three different ways and is not set to start at boot. You read each failure from `systemctl status` and the journal, fix only that, restart, and read again. It is the same scenario as the desktop lab "Services with systemd" (`linux-systemd-services`), on your own machine.

## The idea

Nothing here is new. Chapter 8.4 taught the unit file, `start`, `enable`, `daemon-reload` and the states of a service; chapter 8.7 taught `journalctl -u`; module 4 taught users, groups and modes. The method is what you practise: read the status, find the step that failed, change one thing, restart, read again. The exit status after `status=` names the step. systemd.exec(5) lists the codes: `217/USER` means systemd could not find the user in `User=`, and `203/EXEC` means it could not run the program in `ExecStart=`. A plain number such as `1/FAILURE` means the program ran and chose to exit; its reason is in the journal.

## The safety rules, and why this one needs sudo

A system service, its user and its files live outside your home folder, so `setup.sh` and your `fix.sh` need `sudo`. Your home folder is mode 750 on Ubuntu, so a service user could not read files in `sandbox/`. Everything has a name that starts with `lnx-c16-`:

| What | Where | Undo |
|---|---|---|
| the unit | `/etc/systemd/system/lnx-c16-notes.service` | `sudo bash P/setup.sh undo` |
| the program and its page | `/opt/lnx-c16-notes/` | the same |
| the config, with a fake token | `/etc/lnx-c16-notes.conf` | the same |
| the user you create | `lnx-c16-notes` | the same (`userdel`) |
| the port | `127.0.0.1:3166` | stops with the service |

`P` is short for `challenges/challenge-16-service-that-will-not-start/part-1-fix-the-unit`. Read `setup.sh` before you run it with `sudo`. The test never uses `sudo`.

## Missions

1. Read why the service fails, and create the user it needs (`217/USER`).
2. Let systemd run the program (`203/EXEC`).
3. Let the service read its config, and nobody else (`1/FAILURE`, reason in the journal).
4. Make it start at boot (`is-enabled` says `static`).
5. Write the four fixes into `fix.sh`, so the fix is a runbook, and make the tests pass.

## Steps

Run every command from the root of your repository.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test P/test.mjs` | `fail 1` and, on WSL2 or a VM, more fails; on macOS `skipped 5` |
| 2 | `cat P/setup.sh`, then `sudo bash P/setup.sh` | `installed ...` and `lnx-c16-notes.service is failed` |
| 3 | `systemctl status lnx-c16-notes.service` | `status=217/USER` on the `Main PID` line |
| 4 | `sudo useradd --system --no-create-home --shell /usr/sbin/nologin lnx-c16-notes`, then `sudo systemctl restart lnx-c16-notes.service` and step 3 again | the restart fails, and the status is now `203/EXEC` |
| 5 | `systemctl cat lnx-c16-notes.service` and `ls -l /opt/lnx-c16-notes/notes-server` | `-rw-r--r-- root root`: nobody may run it. Fix it with `chmod`, restart, read again |
| 6 | `journalctl -u lnx-c16-notes.service -n 5` | `notes-server: cannot read /etc/lnx-c16-notes.conf as user lnx-c16-notes`. Fix the group and the mode, restart |
| 7 | `curl -s 127.0.0.1:3166` | `<h1>lnx-c16 notes</h1>` |
| 8 | `systemctl is-enabled lnx-c16-notes.service` | `static`. Add `[Install]` with `WantedBy=multi-user.target`, `sudo systemctl daemon-reload`, `sudo systemctl enable lnx-c16-notes.service` |
| 9 | Write your four fixes into `P/fix.sh`. To prove it works on a fresh copy: `sudo bash P/setup.sh undo`, `sudo bash P/setup.sh`, `sudo bash P/fix.sh` | the status line says `active (running)` |
| 10 | `node --test P/test.mjs` | `pass 7` |
| 11 | Optional: restart the machine (`wsl --shutdown` on Windows), then `systemctl status lnx-c16-notes.service` | `active (running)` since the boot |

When you are done, `sudo bash P/setup.sh undo` removes everything the challenge made.

## How the test checks your work

Two tests read `fix.sh` and run everywhere: one fix for each fault, and no `777`, no change to `User=`, no config readable by everyone. Five tests check the live machine and need systemd: the user is a system user with no login and the unit still says `User=lnx-c16-notes`; the program is owned by root, runnable by others and writable by nobody else; the config belongs to the group `lnx-c16-notes` with nothing for others; the service is active and answers on port 3166; it is enabled, linked in `multi-user.target.wants`, and systemd has read the latest file.

With `LNX_REFERENCE=1` the live tests check the same machine, so run `sudo bash P/reference/fix.sh` first.

## Where each number comes from

| Fact | From |
|---|---|
| `c16.p1.service_uid_number` | the UID of `lnx-c16-notes` from `getent passwd` |
| `c16.p1.main_pid_number` | `systemctl show -p MainPID --value lnx-c16-notes.service` |
| `c16.p1.enabled_state` | `systemctl is-enabled lnx-c16-notes.service` |

## Runs on

WSL2 with systemd on, and a Linux virtual machine. Not a Codespace or a container, where PID 1 is not systemd, and not macOS, which has launchd instead: there the five live tests skip and the two `fix.sh` tests still run. You need `sudo` and `python3`, which Ubuntu has.
