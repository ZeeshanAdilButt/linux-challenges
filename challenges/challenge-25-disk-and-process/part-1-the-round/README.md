# Challenge 25, part 1: the round

This folder holds the machinery of the timed round: the script that builds the shop, the three small scripts it runs, the script that removes it, and the test. Read `../README.md` and `../TIMED.md` first.

## The idea

The shop is made on your own Linux, with process names that start `lnx-c25` and files under `sandbox/c25`. The shop's disk is a 32 MB tmpfs, so it fills quickly and empties when it is unmounted. The test reads the shop the way an interviewer would check it afterwards: is the disk free, is the writer gone for good, is the shop the same process, and are all the orders there?

## Steps

| # | Do this | You should see |
|---|---|---|
| 1 | `cd ~/linux-challenges/challenges/challenge-25-disk-and-process/part-1-the-round` | |
| 2 | `bash setup.sh` | a list of where things change, then `Type yes to go on:` |
| 3 | type `yes`, then your password for `sudo` once, for the mount | `Done. The clock started at ...` |
| 4 | Work the round. Keep notes of each output that proves a fault. | |
| 5 | `cd ~/linux-challenges && node --test challenges/challenge-25-disk-and-process/part-1-the-round/test.mjs` | `pass 5` when all four missions are done |
| 6 | `bash challenges/challenge-25-disk-and-process/part-1-the-round/undo.sh` | `challenge 25: clean` |

The test takes about two seconds, because it looks for the writer twice, two seconds apart.

## What the test checks

| Test | Passes when |
|---|---|
| `process: the writer is stopped, and nothing starts it again` | no process of yours named `lnx-c25-logger` runs, two seconds later still none, and nothing is left that would start one |
| `process: the shop, lnx-c25-web, still runs with its first PID` | the PID in `sandbox/c25/.web.pid` still runs as `lnx-c25-web` |
| `disk: under a third full, and no big deleted file is held open` | `df` shows the tmpfs `lnx-c25-disk` under 34% used, and none of your processes holds a deleted file over 1 MB on it |
| `data: all 20 unsent orders are there, unchanged` | the spool holds exactly the 20 files, each with its first SHA-256 |
| `the round: every mission done, and the time it took` | all four pass; it saves the count, the use and the minutes |

With `LNX_REFERENCE=1` the test checks the reference states instead of the live shop: every check passes on `state-fixed.json`, and fails on `state-broken.json` (the writer and the disk) or on `state-careless.json` (a fix that restarted the shop and lost the orders). `node probe.mjs` prints the live state in the same shape.

## Where each number comes from

`c25.p1.missions_done_count` is the number of the four checks that pass. `c25.p1.disk_use_percent` is the Use% that `df -P` prints for the disk. `c25.p1.minutes_taken` is the time from the end of `setup.sh` to the test run.

## Runs on

WSL2, a Linux virtual machine, or a Codespace where `sudo mount` works. The test reads only `/proc` and `df`, so it needs no systemd. On macOS every test skips with a message.
