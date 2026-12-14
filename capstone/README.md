# Capstone: fix a broken server and defend it

A friend set up a small Linux server for daftar-api, the notes app of this course, and now it is broken again. Notes do not save, and the address the friends use does not open. Nobody remembers what changed. This is the most common job in operations: a machine you did not build, a symptom in someone else's words, and no list of what is wrong. The capstone gives you that job on your own machine, safely, once.

You do it in three parts, in chapters 17.3 to 17.5. You find six faults from evidence and fix each with the smallest change. You harden the server so it is hard to break again, and write a README a stranger can follow. Then you defend your work in a five-minute walkthrough. A mentor scores it with `rubric.md`: 100 points, pass at 65.

## The idea

You do not guess. For each symptom you use the method of chapter 17.2: write the **symptom** in the user's words, pick the **layer** it points at (the machine, the service, a process and its port, or a name and the network), and run the command whose output is **evidence** for a cause. You change one thing, and look again. Every fault goes into `RUNBOOK.md` with the evidence you saw before the fix.

## Do not read break.sh before you finish

`break.sh` is the answer key in another form. The skill the capstone trains is finding a cause on a machine whose history you do not know, and you only practise it if you do not know. Reading the script first turns a diagnosis into a checklist, and the rubric gives 20 points for evidence that you read the machine, not the script. `check.sh` you may read: it says what a healthy server looks like.

## Steps

| # | Command | What you should see |
|---|---|---|
| 1 | `bash capstone/break.sh` | the list of what it will change, then `Type yes to go on:` |
| 2 | type `yes`, then your password for sudo | `Done. The friend's server is set up on this machine, and it is broken.` |
| 3 | `cat sandbox/c11/FRIEND-NOTES.txt` | how the server is meant to work |
| 4 | `cp capstone/RUNBOOK.template.md capstone/RUNBOOK.md` | nothing |
| 5 | the first ten commands of chapter 17.2, into `## Baseline` | the state before you change anything |
| 6 | for each symptom: evidence, one fix, one runbook entry | |
| 7 | `bash capstone/check.sh` | `faults fixed: 6 of 6` and three runbook lines that pass |
| 8 | chapter 17.4, then `bash capstone/check.sh --harden` | eight hardening lines that pass, or one skip for SSH |
| 9 | chapter 17.5, then `bash capstone/check.sh --all` | everything, with the defence |
| 10 | `bash capstone/undo.sh` when the mentor has scored it | `capstone: clean` |

## What you write

| File | Chapter | What it is |
|---|---|---|
| `capstone/RUNBOOK.md` | 17.3 | the baseline and six entries: symptom, evidence, cause, fix, prevention |
| `~/.config/systemd/user/lnx-c11-daftar.service` | 17.3, 17.4 | the unit, fixed and then hardened |
| `~/.config/systemd/user/lnx-c11-nightly.service` and `.timer` | 17.4 | logrotate, then `backup.sh` from challenge 4, every night |
| `capstone/logrotate.conf` | 17.4 | how the request log is rotated |
| `capstone/HANDOVER.md` | 17.4 | the README a stranger can follow |
| `capstone/DEFENCE.md` and `capstone/PROBES.md` | 17.5 | the walkthrough and four answers |

Commit the files in `capstone/` and a copy of your two units (`cp ~/.config/systemd/user/lnx-c11-* capstone/`). Never commit `sandbox/`.

## Safety

The rules in `SAFETY.md` apply. `break.sh` prints everything it will change before it changes anything, and waits for you to type `yes`. Everything it makes is named `lnx-c11` or lives under `sandbox/c11`: a folder, a 16 MB file system in memory, one user unit, one background process that runs as you, and a marked block in `/etc/hosts`. It uses `sudo` for the three steps that need root and says which. `undo.sh` removes all of it, and asks before it removes anything you added in chapter 17.4 outside this repository. A restart of the machine removes part of the setup by itself, so do the faults in one sitting, or run `undo.sh` and `break.sh` again. `check.sh` changes one thing only: it posts a test note.

## Which machines can run this

| Machine | Can it run the capstone? |
|---|---|
| WSL2 with Ubuntu and systemd | yes |
| A Linux virtual machine (Ubuntu 24.04 or 26.04) | yes |
| A Codespace | not checked: the course does not know whether systemd runs there; follow the recorded runs |
| macOS | no: there is no systemd; follow the recorded runs in chapters 17.3 to 17.5 |

You need systemd with a user manager (`systemctl --user status` works), `sudo`, Node.js 22 or later, `ss`, `curl` and `logrotate`. On Ubuntu, `sudo apt install logrotate` adds the last one if `command -v logrotate` prints nothing.
