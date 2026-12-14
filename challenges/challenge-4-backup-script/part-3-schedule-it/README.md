# Challenge 4, part 3: schedule it

A backup you have to remember to run is a backup that stops after a week. cron runs a command at a time you choose, every day, whether you are logged in or not. But cron does not run it the way your terminal does. It starts the command with `/bin/sh`, a smaller `PATH` and no terminal to print to, so a line that works when you paste it can fail at 02:30 with nobody watching. This part writes the line so it cannot fail for those reasons, and keeps what it printed.

## The idea

A cron line is five time fields and a command: minute, hour, day of month, month, day of week (crontab(5)). Three rules make the command safe in cron:

1. **Full paths.** cron's `PATH` is smaller than your shell's, and cron does not start in the folder you tested from. Write the script, SOURCE and DEST as paths that start with `/`.
2. **A log.** cron has no terminal. End the command with `>> /full/path/backup.log 2>&1`: `>>` adds each night's lines to the log, and `2>&1` sends error messages to the same place.
3. **No bare `%`.** cron turns an unescaped `%` into a new line and cuts the command there (crontab(5)). `$(date +%F)` in a cron line breaks it. `backup.sh` already puts the date in the archive name.

## What to change

`crontab.txt` in this folder holds one line that works in a terminal and fails in cron:

```text
0 2 * * * ./backup.sh ~/daftar/data ~/backups > backup-$(date +%F).log
```

Rewrite it with the three rules. Pick a time at night with a fixed minute and hour. Use your own paths: print the script's full path with `realpath challenges/challenge-4-backup-script/part-1-the-script/backup.sh`. SOURCE can be any folder you want to keep, for example `~/daftar/data` written out in full as `/home/<you>/daftar/data`. SOURCE must already exist and must not be empty, or `backup.sh` stops with a message. Make DEST first with `mkdir -p`.

## Steps

Run every command from the root of your repository.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-4-backup-script/part-3-schedule-it/test.mjs` | `pass 3`, `fail 3`: full paths, the log and the `%` |
| 2 | `realpath challenges/challenge-4-backup-script/part-1-the-script/backup.sh` | the full path to use in the line |
| 3 | Edit `crontab.txt` | |
| 4 | `node --test challenges/challenge-4-backup-script/part-3-schedule-it/test.mjs` | `pass 6`, `fail 0` |
| 5 | `cd challenges/challenge-4-backup-script/part-3-schedule-it` | |
| 6 | `cmd=$(grep -v -e '^#' -e '^$' crontab.txt \| cut -d' ' -f6-)` then `echo "$cmd"` | the command part of your line, without the five fields |
| 7 | `env -i HOME="$HOME" LOGNAME="$USER" SHELL=/bin/sh PATH=/usr/bin:/bin /bin/sh -c "$cmd"; echo "exit code: $?"` | `exit code: 0`. This runs the command with an environment close to cron's: almost nothing set, no `~/.local/bin`, no nvm node and no variables exported only in your shell, and `/bin/sh` |
| 8 | `tail -n 3 <your log path>` | the archive path that backup.sh printed |

Step 7 is the test that matters in real life. If it fails here, it would fail in cron, and now you can see why.

## Install it, and remove it again (WSL2 or a virtual machine)

The test never installs anything. When the line passes, you may install it in your own crontab. Look first, because `crontab` replaces your whole crontab with what you give it:

| # | Do this | What it does |
|---|---|---|
| 1 | `crontab -l` | lists your crontab now; `no crontab for <you>` means it is empty |
| 2 | `crontab -e` | opens your crontab in an editor; paste your one line at the end, save and quit |
| 3 | `crontab -l` | shows your line in the list |
| 4 | the next morning: `tail ~/backups/backup.log` | the archive path from the night's run, or the error message |
| 5 | to remove it: `crontab -e`, delete your line, save and quit | removes only your line |
| 6 | `crontab -l` | your line is gone |

Do not use `crontab -r` to remove it: it deletes every line in your crontab, not only this one. If `crontab` is not found on Ubuntu, install it with `sudo apt install cron`. cron must be running for the job to start: with systemd, `systemctl is-active cron` prints `active`.

For a quick check without waiting for the night, set the line to a time two or three minutes from now (`date` prints the time on the machine), wait, read the log, then set it back to the night and save.

## What the test checks

| Test | Checks |
|---|---|
| one job line | exactly one line that is not blank, not a comment and not a `NAME=value` setting |
| five valid fields | minute 0 to 59, hour 0 to 23, day of month 1 to 31, month 1 to 12 (or jan to dec), day of week 0 to 7 (or sun to sat); `*`, lists, ranges and steps; no `@daily` shortcut |
| a fixed minute and hour | the minute and the hour do not start with `*`, so it runs once a night, not every minute or hour |
| full paths | the script ends in `backup.sh`, and it, SOURCE and DEST start with `/` |
| a log | the command ends with `>> /full/path 2>&1` |
| no bare `%` | every `%` is written `\%`, or there is none |

## Where each number comes from

`c4.p3.job_lines_count` is the number of job lines (1). `c4.p3.schedule_text` is your five fields, for example `30 2 * * *`. `c4.p3.log_path_text` is the log path from your line.

## Runs on

Writing and testing the line: WSL2, a virtual machine, a Codespace and macOS. Installing it: WSL2 and a virtual machine, where cron runs as a service. The course does not install cron jobs in a Codespace or on a Mac, even though macOS has `crontab` too. systemd timers, built from the units you meet in module 7, are another way to schedule a job on Ubuntu.
