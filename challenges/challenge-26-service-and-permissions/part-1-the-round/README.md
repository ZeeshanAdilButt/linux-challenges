# Challenge 26, part 1: the round

This folder holds the machinery of the timed round: the app, the script that builds the service, the script that removes it, and the test. Read `../README.md` and `../TIMED.md` first.

## The idea

The service is a real system service, as on a server: a unit in `/etc/systemd/system`, a system account, a team group and a shared folder under `/srv`, all named `lnx-c26`. `setup.sh` also adds you to the team group, so that the test can read the folder as a team member does, with `sg lnx-c26-team`, and never needs `sudo`. The test reads the service and the folder the way an interviewer would check them afterwards.

## Steps

| # | Do this | You should see |
|---|---|---|
| 1 | `cd ~/linux-challenges/challenges/challenge-26-service-and-permissions/part-1-the-round` | |
| 2 | `bash setup.sh` | a list of where things change, then `Type yes to go on:` |
| 3 | type `yes`, then your password for `sudo` once | `Done. The clock started at ...` |
| 4 | Work the round, with `sudo` for the unit and the folder. Keep notes of each output that proves a fault. | |
| 5 | `cd ~/linux-challenges && node --test challenges/challenge-26-service-and-permissions/part-1-the-round/test.mjs` | `pass 5` when all four missions are done |
| 6 | `bash challenges/challenge-26-service-and-permissions/part-1-the-round/undo.sh` | `challenge 26: clean` |

To read a report as a team member: `sudo -u lnx-c26-ben cat FILE`, or as yourself in the group: `sg lnx-c26-team -c 'cat FILE'`. Your shell does not have the new group until you log in again; `sg` gives it to one command.

## What the test checks

| Test | Passes when |
|---|---|
| `service: lnx-c26-reports.service is active, runs as lnx-c26-reports and answers ok` | `systemctl show` says active with no daemon-reload pending, the main process runs as `lnx-c26-reports`, `/health` answers `ok`, and no extra account was made |
| `permissions: a team member can read every report, old and new` | at least three reports, and `test -r` passes on each with the team group |
| `permissions: the running service writes reports the team can read and others cannot` | the `Umask:` line of the main process in `/proc` leaves group read on and other read off |
| `permissions: nobody outside the team can read a report, and the folder is still setgid` | no report has read for others, the folder gives others nothing, and it is still group `lnx-c26-team` with the setgid bit |
| `the round: every mission done, and the time it took` | all four pass; it saves the count, the umask and the minutes |

With `LNX_REFERENCE=1` the test checks the reference states instead of the live service: every check passes on `state-fixed.json` and fails on one bad state, `state-broken.json` (right after setup), `state-service-fixed.json` (after mission 1 only) or `state-careless.json` (a `chmod -R 777` on the folder). `node probe.mjs` prints the live state in the same shape.

## Where each number comes from

`c26.p1.missions_done_count` is the number of the four checks that pass. `c26.p1.service_umask_text` is the `Umask:` value of the running service. `c26.p1.minutes_taken` is the time from the end of `setup.sh` to the test run.

## Runs on

WSL2 with systemd, or a Linux virtual machine, where systemd is PID 1. On macOS and without systemd every test skips with a message.
