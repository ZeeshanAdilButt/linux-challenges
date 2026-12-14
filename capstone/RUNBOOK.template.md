# Runbook: daftar-api on <your machine's name>

This page is for the next person who looks after this server, perhaps at a bad hour, who did not set it up. Write what they will see and what they should type, not what you know.

Copy this file to `capstone/RUNBOOK.md` and fill it in as you work. Write the evidence of each fault before you change anything. Delete every line in angle brackets when you replace it. `bash capstone/check.sh` reads the headings and the field names, so keep them as they are.

## Baseline

The first ten commands of chapter 17.2, run before you changed anything, with their output. Keep each command on a line that starts with `$ `, and its output, or the lines of it that matter, below it.

```text
$ uptime
<output>
$ df -h
<output>
$ free -h
<output>
$ systemctl --user --failed
<output>
$ journalctl --user -p err -b --no-pager
<output>
$ ss -ltnp
<output>
$ ps -o pid,user,lstart,cmd -p <a PID that ss showed>
<output>
$ top -b -n 1 | head -n 15
<output>
$ getent hosts daftar.lnx-c11.test
<output>
$ curl -v --max-time 5 http://daftar.lnx-c11.test:3110/health
<output>
```

## Entries

Copy the block below once for each fault, and number them 1 to 6 in the order you found them. Each entry has five fields. The **Evidence** field holds the command you ran and the output that proved the cause, from before the fix.

### 1. <a short name a stranger would search for, such as: notes do not save>

**Symptom:** <what someone sees, in their own words, with the exact message if there is one>

**Evidence:**

```text
$ <the command you ran, before you changed anything>
<its output, or the lines of it that prove the cause>
```

**Cause:** <one or two sentences: what was wrong, and how you know from the evidence>

**Fix:** <the exact command, or the one line you changed and in which file; then the command that showed it worked>

**Prevention:** <the setting, check or habit that stops it happening again, or that makes it loud next time>
