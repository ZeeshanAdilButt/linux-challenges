# Challenge 5, part 1: the unit file

When you start daftar-api with `node daftar-api/server.mjs &`, it lives only as long as nothing goes wrong. A crash ends it, a restart of the machine ends it, and nobody starts it again. A service manager does that job, and on Ubuntu it is systemd. You describe your app once, in a small text file called a unit, and systemd starts it, watches it and writes down everything it prints. In this part you finish that file for daftar-api and run it.

## The idea

A unit file has sections in square brackets, and each line is `Name=value` (systemd.unit(5)). Three of them matter most for a service:

- `[Unit]` says what it is: `Description=`.
- `[Service]` says how to run it: `ExecStart=` is the command, `WorkingDirectory=` the folder it starts in, `Environment=` the variables it gets, `Restart=` what happens when it ends on its own (systemd.service(5)).
- `[Install]` says when to start it once it is enabled. `WantedBy=default.target` means "with the rest of my services". Part 3 uses it.

systemd does not start your app from your shell. It does not read your `.bashrc`, so it does not know nvm, and it looks for a bare program name only in a fixed list of folders, `/usr/local/bin`, `/usr/bin` and their `sbin` partners (systemd.service(5)). That is why `ExecStart=` needs full paths.

This is a **user unit**: it lives in `~/.config/systemd/user/` and runs under your own user's service manager, so you never need `sudo` and it runs as you. You control it with `systemctl --user`. A unit for the whole machine would live in `/etc/systemd/system/`, need `sudo`, and say `User=amina` to drop root; a user unit cannot switch to another user (systemd.exec(5)), so this file has no `User=` line.

## What is wrong with the starter

`lnx-c5-daftar.service` in this folder has three problems. Each one shows up as a different symptom, and the steps below make you meet them in order.

1. `WorkingDirectory=` points at the `daftar-api` folder. `DATA_DIR=sandbox/c5/data` is a relative path, so the notes would land in `daftar-api/sandbox/c5/data`, outside the sandbox. It must be the root of your repository.
2. `ExecStart=node daftar-api/server.mjs` gives no full path. systemd will not find node from nvm, and if it finds `/usr/bin/node` from apt, that is Node.js 18 (chapter 8.2).
3. There is no `Restart=` line, so the default `Restart=no` applies: after a crash, daftar-api stays down. Add `Restart=on-failure` and `RestartSec=2s`. The default wait, 100 ms, is so short that a crash loop reaches systemd's start limit, 5 starts in 10 s by default (systemd-system.conf(5)), within a second.

## Steps

Run every command from the root of your repository. `YOU` in the file stands for your user name.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-5-a-service/part-1-the-unit-file/test.mjs` | `pass 0`, `fail 7`: the first message says there is no `~/.config/systemd/user/lnx-c5-daftar.service` |
| 2 | `sed -i "s/YOU/$USER/g" challenges/challenge-5-a-service/part-1-the-unit-file/lnx-c5-daftar.service` | nothing; `grep YOU` on the file now finds nothing |
| 3 | `mkdir -p ~/.config/systemd/user && cp challenges/challenge-5-a-service/part-1-the-unit-file/lnx-c5-daftar.service ~/.config/systemd/user/ && systemctl --user daemon-reload` | nothing |
| 4 | `systemctl --user start lnx-c5-daftar.service` | `Job for lnx-c5-daftar.service failed because the control process exited with error code.` |
| 5 | `systemctl --user status lnx-c5-daftar.service` | `Active: failed`, and `status=203/EXEC`: systemd could not find `node` |
| 6 | `command -v node` and `realpath .` | the full path of your node, for example `/home/amina/.nvm/versions/node/v24.24.0/bin/node`, and of your repository |
| 7 | Fix the three problems in the file in this folder, then repeat step 3 | nothing |
| 8 | `systemctl --user restart lnx-c5-daftar.service` then `systemctl --user status lnx-c5-daftar.service` | `Active: active (running)`, a `Main PID`, and the line `daftar-api 1.0.0 listening on 127.0.0.1:3005` |
| 9 | `curl -s localhost:3005/health` | `ok` |
| 10 | `node --test challenges/challenge-5-a-service/part-1-the-unit-file/test.mjs` | `pass 7`, `fail 0` |

Every time you change the file, repeat step 3. `daemon-reload` makes systemd read unit files again; without it, systemd keeps running the old version, and `systemctl status` warns you that the file changed on disk.

If step 4 says `status=200/CHDIR` instead, the folder in `WorkingDirectory=` does not exist: check for a `YOU` that is left over.

## What the test checks

| Test | Checks |
|---|---|
| installed | `~/.config/systemd/user/lnx-c5-daftar.service` exists and is the same as the file in this folder |
| loaded | `LoadState=loaded` and `NeedDaemonReload=no` in `systemctl --user show` |
| ExecStart | the program is a full path to Node.js 22 or later, and the second word is the full path to `daftar-api/server.mjs` |
| WorkingDirectory | the root of your repository |
| Restart | `Restart=on-failure`, and `RestartUSec` between 1 and 60 seconds |
| running | `ActiveState=active`, and `GET /health` on the port from `Environment=PORT=` answers 200 |
| a note | `POST /note` saves the note in `sandbox/c5/data/notes.log` of your repository; the test posts only when `WorkingDirectory` is right |

The test only reads what systemd loaded and talks to the running service. It never installs, starts or stops your unit.

## Where each number comes from

`c5.p1.restart_sec_s` is your `RestartSec` in seconds, read from `RestartUSec`. `c5.p1.port_number` is the port from `Environment=PORT=` (3005). `c5.p1.health_status_code` is the answer to `/health` (200).

## Runs on

WSL2 with systemd on (the default for the Ubuntu that `wsl --install` gives you) and a Linux virtual machine. A Codespace and macOS have no systemd for you to use, so the test skips there: follow the recorded run in chapter 8.8. Nothing in this part needs `sudo`. To remove everything later, run `systemctl --user disable --now lnx-c5-daftar.service`, then `bash toolkit/cleanup.sh 5`.
