# Challenge 24: a broken box in 30 minutes

In a Linux interview, the troubleshooting round often sounds like this: "Here is a machine. Users say it is broken. You have thirty minutes, and please talk while you work." The interviewer is not only waiting for it to work. They listen for a method: what you read first, what you expect each command to show, and whether each change has a reason. This challenge is that round, on your own Linux.

## The box

A friend runs a small notes app on a box of their own. Their message is all you get:

> Friends say their notes do not save, and the address I gave them does not open: `http://notes.lnx-c24.test:3124/`.

`bash part-1-the-round/setup.sh` builds that box on your machine and leaves it broken in four places. It tells you where it changes things, not what is wrong. Finding that is the round.

## The rules of the round

1. The clock starts when `setup.sh` prints `Done`. The time box is 30 minutes.
2. Talk aloud, or write one line per step in `ROUND.md` in this folder: the command, what you expect, what you saw, what you decide.
3. Read before you change. Save what your first commands print.
4. Make one change for each cause, the smallest one that fixes it, and look again after it.
5. Keep every note. A lost note costs more than a slow fix.
6. Do not read `setup.sh` before or during the round. It is the answer key in another form.
7. When you think you are done, run the test. It records your time.

## The missions

| # | Mission | Done when |
|---|---|---|
| 1 | Find why notes do not save, at the machine level | the notes disk is mounted from one correct `/etc/fstab` line and the three old notes are there |
| 2 | Get the notes service running | `lnx-c24-notes.service` is active, runs as you and answers `ok` |
| 3 | Let the service save a note, with the smallest change | a POST to `/note` answers 201, and `notes.log` is not open to every user |
| 4 | Make the address reach this machine | `notes.lnx-c24.test` gives 127.0.0.1 and the page opens by name |

The faults can be found in any order, but some hide behind others: a note cannot save until the service runs.

## How it is scored

`TIMED.md` has the scoring table out of 100 and what an interviewer listens for. The test scores the four faults and the time. A mentor, or a friend with the table, scores your method from your recording or your notes file. The model answer is with your mentor, in the reference build; ask for it after your round, not before.

## Files

| Path | What it is |
|---|---|
| `TIMED.md` | the time box, the scoring table, what an interviewer watches for |
| `part-1-the-round/` | `setup.sh`, `undo.sh`, the app, the test and its README |

## Safety

Everything the round makes is under `sandbox/c24` or is named `lnx-c24`: one user unit, one 16 MB disk in the file `sandbox/c24/data.img`, one block in `/etc/fstab` and one in `/etc/hosts`. The fstab line has `noauto` and `nofail`, so it is never mounted at boot and can never stop a boot, even before you fix it. `setup.sh` and `undo.sh` ask before they change anything and use `sudo` only for the mount, two `chown` lines, `/etc/fstab` and `/etc/hosts`. `bash part-1-the-round/undo.sh` removes all of it.

## Runs on

WSL2 with systemd, or a Linux virtual machine. On macOS, a Codespace without systemd, or a phone, use the desktop lab `linux-interview-broken-box` in the Edorax desktop app, which runs the same round on a small Linux virtual machine on your computer, or follow the phone path of chapter 19.2.
