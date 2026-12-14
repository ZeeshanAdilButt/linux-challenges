# Recorded run: challenge 4, part 3

Recorded on macOS 26.6 with bash 3.2.57 and Node.js 26.4.0 on 2026-11-15. The reference line uses `/home/amina`; for the run, the same paths were made in a scratch folder, which is shown as `/home/amina`. No crontab was installed. On a Mac, `/bin/sh` is bash in POSIX mode; on Ubuntu it is dash, and the command behaves the same.

| Command | Output | Note |
|---|---|---|
| `node --test challenges/challenge-4-backup-script/part-3-schedule-it/test.mjs` (starter) | `✔ crontab.txt holds exactly one job line` / `✔ the five time fields are valid` / `✔ the backup runs at a fixed minute, not every minute` / `✖ the script and its two folders are full paths` / `✖ both output streams are added to a log file` / `✖ no bare % in the command` | three planted faults |
| (the same, first failure message) | `The script must be a full path to backup.sh, starting with /. It is ./backup.sh. cron does not start in the folder you tested from, so ./backup.sh is not found. Print yours with: realpath backup.sh` | |
| `node --test challenges/challenge-4-backup-script/part-3-schedule-it/test.mjs` (fixed) | six `✔` lines / `ℹ pass 6` / `ℹ fail 0` | |
| `cmd=$(grep -v -e '^#' -e '^$' crontab.txt \| cut -d' ' -f6-)` then `echo "$cmd"` | `/home/amina/linux-challenges/challenges/challenge-4-backup-script/part-1-the-script/backup.sh /home/amina/daftar/data /home/amina/backups >> /home/amina/backups/backup.log 2>&1` | the command part of the line |
| `env -i HOME="$HOME" LOGNAME="$USER" SHELL=/bin/sh PATH=/usr/bin:/bin /bin/sh -c "$cmd"; echo "exit code: $?"` | `exit code: 0` | nothing on the screen: the output went to the log |
| `cat ~/backups/backup.log` | `/home/amina/backups/backup-data-20261115-195745.tar.gz` | |
| the same command with SOURCE changed to `/home/amina/daftar/gone` | `exit code: 1` | |
| `cat ~/backups/backup.log` | `/home/amina/backups/backup-data-20261115-195745.tar.gz` / `backup.sh: source folder not found: /home/amina/daftar/gone` | the error is in the log, after the earlier night's line |

Installing with `crontab -e` and removing it again was not run here: the course never installs a crontab on the author's Mac. To be recorded on Ubuntu 24.04.

Facts written by the test: `c4.p3.job_lines_count = 1`, `c4.p3.schedule_text = 30 2 * * *`, `c4.p3.log_path_text = /home/amina/backups/backup.log`.
