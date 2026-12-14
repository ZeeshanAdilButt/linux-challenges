# Challenge 26: a service that will not start and a permissions puzzle, in 20 minutes

"A service will not start. What do you do?" is one of the most common Linux interview questions, and the next question is often about permissions: "it starts now, but the team cannot read what it writes". Both have a quick wrong answer, a new account or `chmod 777`, and a slower right one that starts by reading what the machine says. This challenge is that round, on your own Linux.

## The service

A reports service writes a small report when it starts and on every request to `/run`. The team's message is all you get:

> The reports service does not start since the last change. Everyone in the team must be able to read every report, and nobody else. The old reports are fine; please keep it that way for the new ones.

`bash part-1-the-round/setup.sh` builds the service on your machine and leaves it broken. It tells you where it changes things, not what is wrong.

## The rules of the round

1. The clock starts when `setup.sh` prints `Done`. The time box is 20 minutes.
2. Talk aloud, or write one line per step in `ROUND.md` in this folder: the command, what you expect, what you saw, what you decide.
3. Read the status and the journal before you open any file.
4. Use the accounts and groups the machine already has. Do not run the service as root.
5. Open nothing to users outside the team. Fix the cause, then what it already broke.
6. Do not read `setup.sh` before or during the round.
7. When you think you are done, run the test. It records your time.

## The missions

| # | Mission | Done when |
|---|---|---|
| 1 | Get the service running | `lnx-c26-reports.service` is active, runs as `lnx-c26-reports` and answers `ok` |
| 2 | Let the team read every report | a team member can read the old reports and the new ones |
| 3 | Keep it that way | the running service writes reports the team can read and others cannot |
| 4 | Keep everyone else out | no report and not the folder is open to users outside the team |

Mission 2 only shows itself after mission 1: the puzzle is in what the service writes.

## How it is scored

`TIMED.md` has the scoring table out of 100 and what an interviewer listens for. The test scores the four missions and the time; a mentor, or a friend with the table, scores your method. The model answer is with your mentor, in the reference build; ask for it after your round.

## Safety

The round makes one system unit, one folder under `/srv`, two accounts and one group, all named `lnx-c26`, and it adds you to that group. `setup.sh` and `undo.sh` ask before they change anything. The fixes need `sudo` too, because the service and its folder belong to the system, as on a real server. `bash part-1-the-round/undo.sh` removes all of it, and the group with it.

## Runs on

WSL2 with systemd, or a Linux virtual machine: systemd must be PID 1. Not a Codespace without systemd, and not macOS. There, use the desktop lab `linux-interview-service-and-permissions` in the Edorax desktop app, or the phone path of chapter 19.4.
