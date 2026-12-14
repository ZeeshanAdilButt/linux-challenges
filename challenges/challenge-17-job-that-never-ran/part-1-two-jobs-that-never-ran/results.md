# Run: challenge 17

Rows 1 to 4 were recorded on macOS 26.6 with bash 3.2.57 and Node.js 26.4.0 on 2026-11-15, in a scratch copy of the repository, with `sandbox/c17` made by hand as `setup.sh` makes it (setup.sh itself refuses to run on macOS). The `~/linux-challenges` in row 2 replaces the scratch path. Rows 5 to 9 are constructed from the documented formats (crontab(5), systemd.timer(5), systemctl(1)), not recorded, for the made-up user `amina` (UID 1000) on `amina-laptop`. To be re-recorded on Ubuntu 24.04.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `PATH="$PWD/sandbox/c17/bin:$PATH" bash sandbox/c17/report.sh` | `orders today: 3` | recorded: works by hand |
| 2 | `env -i PATH=/usr/bin:/bin /bin/bash sandbox/c17/report.sh` | `sandbox/c17/report.sh: line 5: lnx-c17-count: command not found` / `orders today: ` | recorded: cron's short PATH |
| 3 | the same with `reference/report.sh` | `orders today: 3` | recorded: full path from the script's folder |
| 4 | `node --test P/test.mjs` (starter, macOS) | `✖ crontab-line.txt: cron gets the whole command, every minute` / `✖ report.sh finds lnx-c17-count with cron's short PATH` / `✖ lnx-c17-report.timer: a time that comes every night, and an [Install] section` / three tests skipped | recorded |
| 5 | `bash P/setup.sh` | `copied report.sh to /home/amina/linux-challenges/sandbox/c17/report.sh` / `installed in your crontab: * * * * * /home/amina/linux-challenges/sandbox/c17/report.sh > /home/amina/linux-challenges/sandbox/c17/report-$(date +%F).log 2>&1` / `installed the user units lnx-c17-report.service and lnx-c17-report.timer (not enabled)` / `Tip for this terminal only, ...` | constructed from setup.sh's own echo lines |
| 6 | `ls sandbox/c17` after two minutes | `bin  orders.txt  report.sh` | constructed: no log, because of the `%` |
| 7 | after the `\%` fix: `cat sandbox/c17/report-2026-11-15.log` | `/home/amina/linux-challenges/sandbox/c17/report.sh: line 5: lnx-c17-count: command not found` / `orders today: ` | constructed: the same lines as row 2 |
| 8 | `systemctl --user is-enabled lnx-c17-report.timer` after `enable --now` | `enabled` | constructed |
| 9 | `cat sandbox/c17/timer.log` after `systemctl --user start lnx-c17-report.service` | `orders today: 3` | constructed: the same line as row 3 |
| 10 | `bash tools/test-all.sh challenge-17-job-that-never-ran` (macOS) | `starter: ℹ pass 0 ℹ fail 3 ℹ skipped 3   reference: ℹ pass 3 ℹ fail 0 ℹ skipped 3` | recorded |

`P` is `challenges/challenge-17-job-that-never-ran/part-1-two-jobs-that-never-ran`.
