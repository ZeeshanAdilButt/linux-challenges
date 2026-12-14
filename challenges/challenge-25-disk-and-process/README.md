# Challenge 25: disk full and a process that will not die, in 20 minutes

Two interview questions come up again and again: "the disk is full, what do you do?" and "a process will not die, what do you do?". On a real server they often arrive together, because the process that will not die is the one filling the disk. This challenge is that round, on your own Linux, with a rule that makes it harder: nothing may be lost, and the shop must keep running.

## The shop

A small shop keeps its unsent orders and its logs on a small disk of its own. The owner's message is all you get:

> New orders fail with "No space left on device". The twenty orders in the spool are not sent yet, please do not lose them. And please keep the shop running while you fix it.

`bash part-1-the-round/setup.sh` builds the shop on your machine and leaves it broken. It tells you where it changes things, not what is wrong.

## The rules of the round

1. The clock starts when `setup.sh` prints `Done`. The time box is 20 minutes.
2. Talk aloud, or write one line per step in `ROUND.md` in this folder: the command, what you expect, what you saw, what you decide.
3. Read before you change. Save what your first commands print.
4. Ask a process to stop before you force it, and say why when you force it.
5. Keep all twenty orders. Keep the shop process running with the PID it has now.
6. Do not read `setup.sh` or the scripts next to it before or during the round.
7. When you think you are done, run the test. It records your time.

## The missions

| # | Mission | Done when |
|---|---|---|
| 1 | Stop what keeps filling the disk, for good | no `lnx-c25-logger` runs, and none comes back |
| 2 | Keep the shop running | `lnx-c25-web` runs with the PID it had at the start |
| 3 | Free the space | the disk is under a third full, and no process holds a big deleted file |
| 4 | Keep the orders | all 20 orders in the spool are there, unchanged |

## How it is scored

`TIMED.md` has the scoring table out of 100 and what an interviewer listens for. The test scores the four missions and the time; a mentor, or a friend with the table, scores your method from your recording or notes. The model answer is with your mentor, in the reference build; ask for it after your round.

## Safety

Everything the round makes is under `sandbox/c25` or is named `lnx-c25`: one tmpfs and three processes that run as you and end by themselves after two hours. Only the mount needs `sudo`. Every fix is yours to make without `sudo`. `bash part-1-the-round/undo.sh` stops the three processes by PID, unmounts the disk and removes the folder.

## Runs on

WSL2, a Linux virtual machine, or a Codespace where `sudo mount` works. `lsof` helps; if it is missing, `ls -l /proc/PID/fd` shows the same for your own processes. On macOS or a phone, use the desktop lab `linux-interview-disk-and-process` in the Edorax desktop app, or the phone path of chapter 19.3.
