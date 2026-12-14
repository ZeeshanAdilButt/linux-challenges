# Challenge 17: the job that never ran

A report should have run every minute and a backup every night. Neither ever ran, and nobody saw an error, because a scheduled job has no screen. This challenge plants the same two silent faults in a cron line of your own crontab, and two more in a systemd user timer. You find each one from the evidence, fix it, and prove the next run. It is the same scenario as the desktop lab "The job that never ran" (`linux-lab-the-job-that-never-ran`), on your own machine.

## The idea

Nothing here is new. Chapter 7.5 taught the five cron fields, why a job that works by hand fails in cron (cron does not read your shell startup files, so a folder only your own shell adds, such as ~/.local/bin, is missing), keeping the output in a log, and the `%` rule: crontab(5) says cron turns an unescaped `%` into a new line and passes the rest to the command as input. Chapter 8.5 taught timers: a `.timer` unit starts the `.service` of the same name at the times in `OnCalendar=`, and it must be enabled and started like a service. `systemd-analyze calendar` tests a time before you trust it.

## The safety rules

No `sudo`. `setup.sh` writes `sandbox/c17/`, adds one marked line to your own crontab and keeps every other line, and writes two user units named `lnx-c17-report` in `~/.config/systemd/user`. `bash P/setup.sh undo` removes the crontab line and the units, and `bash toolkit/cleanup.sh 17` removes `sandbox/c17`. Read `setup.sh` before you run it. `P` is short for `challenges/challenge-17-job-that-never-ran/part-1-two-jobs-that-never-ran`.

## Missions

1. Find why cron never wrote a log, and fix the line (`crontab-line.txt`).
2. Find why the report says `command not found` under cron, and fix `report.sh`.
3. Find why the timer never fired, and fix `lnx-c17-report.timer`.
4. Enable and start the timer, and prove the next run with `list-timers` and one run through systemd.

## Steps

Run every command from the root of your repository. You edit three files in `P`, then run `bash P/setup.sh` again to install them.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test P/test.mjs` | `fail 3`, and on Linux with systemd three more |
| 2 | `cat P/setup.sh`, then `bash P/setup.sh` | `installed in your crontab: * * * * * ...` and `installed the user units ... (not enabled)` |
| 3 | `export PATH="$PWD/sandbox/c17/bin:$PATH"`, then `bash sandbox/c17/report.sh` | `orders today: 3`: it works by hand |
| 4 | Wait two minutes, then `ls sandbox/c17` and `journalctl -u cron -n 5` | cron started the job, and there is no `report-*.log` |
| 5 | Read `P/crontab-line.txt`. Write `\%` for the `%`. Run `bash P/setup.sh` again and wait a minute | `sandbox/c17/report-2026-11-15.log` appears, with your date |
| 6 | `cat sandbox/c17/report-*.log`, then `env -i PATH=/usr/bin:/bin /bin/bash sandbox/c17/report.sh` | `lnx-c17-count: command not found` in both |
| 7 | In `P/report.sh`, call the tool by its full path, from the folder of the script. `bash P/setup.sh`, wait a minute, read the newest log | `orders today: 3` |
| 8 | `systemctl --user list-timers --all`, `systemctl --user cat lnx-c17-report.timer`, `systemd-analyze calendar '2025-01-01 02:30:00'` | the timer is not active, and the time has no next elapse |
| 9 | In `P/lnx-c17-report.timer`, write `OnCalendar=*-*-* 02:30:00`. `bash P/setup.sh`, then `systemctl --user enable --now lnx-c17-report.timer` | `Created symlink ...` |
| 10 | `systemctl --user list-timers lnx-c17-report.timer`, then `systemctl --user start lnx-c17-report.service` and `cat sandbox/c17/timer.log` | a NEXT time at 02:30, and `orders today: 3` |
| 11 | `node --test P/test.mjs` | `pass 6` |

To check the reference files on Linux, install them with `LNX_C17_FROM=P/reference bash P/setup.sh`, do steps 9 and 10, wait a minute, then run the test with `LNX_REFERENCE=1`.

## How the test checks your work

Three tests read and run your files and work on every machine: the cron line keeps its schedule and has no bare `%`; `report.sh`, copied with a fresh tool into `sandbox/c17/check`, prints `orders today: 3` under `env -i PATH=/usr/bin:/bin`; the timer's `OnCalendar=` is not one fixed date and it has `WantedBy=timers.target`. Three tests need Linux with systemd: your crontab has the fixed line and cron has written a log that says `orders today: 3`; the timer is enabled, active and has a next run; and `lnx-c17-report.service` has run once with success and wrote `orders today: 3` to `sandbox/c17/timer.log`.

## Where each number comes from

| Fact | From |
|---|---|
| `c17.p1.cron_logs_count` | the number of `report-*.log` files cron wrote in `sandbox/c17` (one a day, as the date is in the name) |
| `c17.p1.next_elapse_text` | `systemctl --user show -p NextElapseUSecRealtime --value lnx-c17-report.timer` |

## Runs on

WSL2 with systemd on, and a Linux virtual machine, with cron running (`systemctl status cron`; on Ubuntu, `sudo apt install cron` if it is missing). A Codespace has no systemd user manager, so the timer part skips there. On macOS `setup.sh` refuses to run, because it would change your crontab; the first three tests still run on your edited files. A user timer runs only while your user manager runs, so it fires at 02:30 only if you are logged in, or after `loginctl enable-linger` (chapter 8.4).
