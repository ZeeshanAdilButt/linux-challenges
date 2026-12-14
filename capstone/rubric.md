# Capstone rubric: fix a broken server and defend it

100 points. The pass mark is 65. A mentor scores it in about 45 minutes from your repository, your recording and one to three follow-up questions. `bash capstone/check.sh --all` confirms the lines a script can confirm; the mentor reads the rest.

| Area | Points | What earns them |
|---|---|---|
| Evidence before change | 20 | You read before you changed, and your runbook proves it |
| Each fault found and fixed | 30 | 5 points for each of the six faults |
| Smallest fix | 10 | Each fix changes the one thing that was wrong |
| Hardening | 15 | The server is hard to break again, and a stranger can run it |
| Runbook quality | 15 | A tired stranger can use your runbook |
| Defence | 10 | You can explain what you did, with your own numbers |

## The lines, point by point

### Evidence before change (20)

| Points | Line | Who checks |
|---|---|---|
| 2 | `## Baseline` in RUNBOOK.md holds at least 8 of the first ten commands of chapter 17.2, with their output, from before any change | check.sh, then the mentor reads the times |
| 18 | 3 for each fault: its **Evidence** field holds the command and the output from the broken state that proves the cause (not the output after the fix) | check.sh finds a mark of the broken state for each fault; the mentor reads whether it proves the cause |

### Each fault found and fixed (30)

| Points | Line | Who checks |
|---|---|---|
| 5 each | The fault has a complete runbook entry, and the check.sh line for it passes | check.sh and the mentor |

A fix that passes check.sh but has no entry earns 2 of the 5. An entry without a working fix earns 2 of the 5.

### Smallest fix (10)

Start at 10 and take off 2 for each fix that changed more than the cause, down to 0. These cost 2 each:

- a folder or file opened to every user (`chmod 777`, `chmod o+w`), or `chown -R` on more than the folder that was wrong without a reason in the entry
- the service run with `sudo`, or moved to root
- the port changed away from 3110, or the data disk made bigger or unmounted
- a process stopped with `kill -9` first, or by name (`pkill`, `killall`)
- the name line deleted from `/etc/hosts` instead of corrected
- two things changed at once for one symptom, with no evidence in between

### Hardening (15)

| Points | Line | Who checks |
|---|---|---|
| 3 | The service runs as your user, never as root, with `MemoryMax=`, `Restart=on-failure` and `NoNewPrivileges=yes`; the entry or README says why a user unit and not a service user | check.sh, mentor for the reason |
| 2 | It starts at boot with nobody logged in: enabled, and lingering on | check.sh |
| 2 | The request log goes to a file that logrotate rotates every night | check.sh |
| 3 | `backup.sh` from challenge 4 runs every night from a timer or a cron line, and one archive was restored and compared | check.sh for the archive, mentor for the restore |
| 2 | ufw is on and allows in only SSH and 3110/tcp | check.sh, or the pasted `sudo ufw status verbose` |
| 1 | SSH takes keys only, tested from a second terminal; or the README says this machine has no SSH server | check.sh and the mentor |
| 2 | HANDOVER.md has its six sections, and a stranger could start, stop, check, restore and debug the service from it | check.sh for the sections, mentor for the rest |

### Runbook quality (15)

| Points | Line |
|---|---|
| 6 | Six complete entries: symptom, evidence, cause, fix and prevention (1 each) |
| 3 | Every fix is an exact command or an exact line in a named file, followed by the check that showed it worked |
| 3 | Every prevention names a setting, a check or a habit, not "be careful" |
| 3 | A stranger could follow it: the symptom is in the user's words, the headings are searchable, and nothing depends on knowing what you know |

### Defence (10)

| Points | Line |
|---|---|
| 4 | A five-minute walkthrough (DEFENCE.md and a recording) with its five sections and at least four numbers from your own runbook |
| 3 | Three probes answered: each names a command or a file and gives the reason (1 each) |
| 3 | The troubleshooting walk-through goes in order, reads before it changes, and changes one thing at a time |

## Paths

The laptop path runs the scripts on your own WSL2 or virtual machine with systemd, and can earn the pass mark. The phone path follows the recorded runs in chapters 17.3 to 17.5 and writes the runbook, the defence and the answers from them, marked as recorded. A mentor can score its runbook quality and defence, 25 points at most, so a phone submission is a read-along completion and does not earn the pass mark.
