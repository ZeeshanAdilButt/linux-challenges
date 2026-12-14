# Part 3: rotate the access log

`access.log` is 40 MiB and grows every two seconds, and nothing rotates it. Chapter 8.7: logrotate renames a log, starts a new one and deletes the oldest copies. The worker opened `access.log` once and never reopens it, so after a plain rename it would go on writing into `access.log.1`. `copytruncate` copies the log and empties the original in place instead.

## Steps

| # | Command | What you should see |
|---|---|---|
| 1 | `cat challenges/challenge-19-disk-filled-up/part-3-rotate-the-log/logrotate.conf` | `create 0644` and two TODOs |
| 2 | fix both TODOs: one line for a log that is never reopened, one for gzipped copies | |
| 3 | `bash challenges/challenge-19-disk-filled-up/part-3-rotate-the-log/rotate.sh -d` | logrotate's dry run, with no line that starts with `error:` |
| 4 | `bash challenges/challenge-19-disk-filled-up/part-3-rotate-the-log/rotate.sh` | `+ logrotate -f -s sandbox/c19/logrotate.state sandbox/c19/logrotate.conf` |
| 5 | `ls -l sandbox/c19/log` | `access.log.1.gz`, and `access.log` small again |
| 6 | `stat -c '%s' sandbox/c19/log/access.log`, twice, a few seconds apart | the number grows: the worker still writes to `access.log` |
| 7 | `node --test challenges/challenge-19-disk-filled-up/part-3-rotate-the-log/test.mjs` | 3 of 3 pass on Ubuntu |

`rotate.sh` writes your rule with the real folder in place of `@LOGDIR@` to `sandbox/c19/logrotate.conf`, with mode 644, because logrotate ignores a rule others may change. It keeps logrotate's state in `sandbox/c19/logrotate.state`, so logrotate runs as you, without root. On a server the rule would live in `/etc/logrotate.d/` and the daily `logrotate.timer` would run it.

## The test

- `logrotate.conf rotates access.log with compress, a rotate count and copytruncate` (any machine; saves `c19.p3.copies_count`)
- `logrotate with your rule leaves a .1.gz copy, and the worker goes on writing to access.log` (needs logrotate; a worker of its own in `sandbox/c19/test-p3`)
- `in your sandbox/c19/log, access.log was rotated` (needs logrotate and `setup.sh`; saves `c19.p3.access_after_kb`)
