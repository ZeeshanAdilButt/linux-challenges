# Challenge 24, part 1: the round

This folder holds the machinery of the timed round: the script that breaks the box, the script that removes it, and the test that scores what a script can score. Read `../README.md` and `../TIMED.md` first. They say what the round is and how it is scored.

## The idea

The box is made on your own Linux, with names that start `lnx-c24` and files under `sandbox/c24`. It has a small notes app, a small disk of its own in a file with a line in `/etc/fstab`, a user service and a name in `/etc/hosts`. Four things are wrong. The test reads the box the way an interviewer would check it afterwards: does it work, and is anything lost or opened up that should not be?

## Steps

| # | Do this | You should see |
|---|---|---|
| 1 | `cd ~/linux-challenges/challenges/challenge-24-broken-box/part-1-the-round` | |
| 2 | `bash setup.sh` | a list of where things change, then `Type yes to go on:` |
| 3 | type `yes`, then your password for `sudo` once | `Done. The clock started at ...` |
| 4 | Work the round. Keep notes of each output that proves a fault. | |
| 5 | `cd ~/linux-challenges && node --test challenges/challenge-24-broken-box/part-1-the-round/test.mjs` | `pass 5` when all four faults are fixed |
| 6 | `bash challenges/challenge-24-broken-box/part-1-the-round/undo.sh` | `challenge 24: clean` |

Run step 5 as soon as you think you are done: the time it saves is the time between the end of `setup.sh` and this run. Each run of the test posts one test note, so `notes.log` grows by one line each time.

## What the test checks

| Test | Passes when |
|---|---|
| `disk: the notes disk is mounted from one correct fstab line, and the three old notes are there` | exactly one `/etc/fstab` line names `sandbox/c24/data`, with the type `ext4`; an ext4 file system from a loop device is mounted there; and the first three lines of `notes.log` are the original three |
| `service: lnx-c24-notes.service is active, runs as you and answers ok` | `systemctl --user show` says active, no daemon-reload is pending, its main process runs as you, and `/health` on 127.0.0.1:3124 answers `ok` |
| `permissions: notes.log is yours, not open to every user, and a note saves (201)` | `notes.log` belongs to you, others have no `w`, the old notes are intact, and a POST to `/note` answers 201 |
| `name: notes.lnx-c24.test gives 127.0.0.1 on one line, and the page opens by name` | `getent ahostsv4` gives 127.0.0.1 first, one line in `/etc/hosts` names the host, and `/health` answers by name |
| `the round: all four faults fixed, and the time it took` | all four checks pass; it saves the count and the minutes |

With `LNX_REFERENCE=1` the test checks `reference/state-fixed.json` and `reference/state-broken.json` instead of the live box: every check must pass on the fixed state and fail on the broken one. `node probe.mjs` prints the live state in the same shape.

## Where each number comes from

`c24.p1.faults_fixed_count` is the number of the four checks that pass. `c24.p1.minutes_taken` is the time from the end of `setup.sh` (`sandbox/c24/.started`) to the test run, to a tenth of a minute.

## Runs on

WSL2 with systemd on, or a Linux virtual machine. Not macOS (no systemd, no loop mount, no `/proc`) and not a Codespace without systemd: there every test skips with a message, and the desktop lab `linux-interview-broken-box` is the way to do the round. `setup.sh` and `undo.sh` use `sudo` for the mount, two `chown` lines, `/etc/fstab` and `/etc/hosts`, and say so before they do. The fstab line has `noauto` and `nofail`, so your machine boots normally whatever state the round is in.
