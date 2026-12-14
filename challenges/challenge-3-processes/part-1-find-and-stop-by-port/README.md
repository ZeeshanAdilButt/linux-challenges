# Challenge 3, part 1: find and stop by port

You run `npm start` and Node.js says `EADDRINUSE: address already in use`. Some program you cannot see still holds the port, maybe a server you started in a terminal you closed. Restarting the laptop works, but it is slow and it teaches you nothing. This part shows you how to find the one process that holds a port, see what it is, and ask it to stop, so you never need to guess.

## The idea

A port belongs to one process, and every process has a number, its PID. So the path is always the same: from the port to the PID, from the PID to what the process is, then a signal to that PID. Send SIGTERM first. It asks the process to stop and lets it clean up. SIGKILL (`kill -9`) ends it at once, with no clean-up, and it is the last resort, not the first.

The script `start-stray.sh` starts a small Node.js server, `lnx-c3-stray.mjs`, that holds a port and keeps running when you close the terminal. A small watcher waits for it and saves how it ended in `sandbox/c3/stray.exit`: 143 means SIGTERM (128 + 15), and 137 means SIGKILL (128 + 9). That is how the test can tell which signal you used.

## Steps

Run every command from the root of your repository. On a Mac, use `command` where these steps say `cmd`. It works on Linux too.

| # | Do this | You should see |
|---|---|---|
| 1 | `bash challenges/challenge-3-processes/part-1-find-and-stop-by-port/start-stray.sh` | `A stray server now holds port 3003. Find it by its port and stop it with SIGTERM.` |
| 2 | `lsof -i :3003` | one line for `node`, with its PID in the second column |
| 2, Linux | `ss -ltnp 'sport = :3003'` | `users:(("node",pid=...,fd=...))` at the end of the line |
| 3 | `ps -o pid,ppid,stat,cmd -p PID`, with the PID from step 2 | `node lnx-c3-stray.mjs 3003` |
| 4 | `ps -ef \| grep lnx-c3` | two lines: the stray, and the watcher that is its parent (its PID is the stray's PPID) |
| 5 | `kill PID` | nothing: `kill` sends SIGTERM unless you name another signal |
| 6 | `cat sandbox/c3/stray.exit` | `143` |
| 7 | `lsof -i :3003` | nothing: the port is free |
| 8 | Fill in TODO 1 to 4 in `stop-by-port.sh` | the same four steps, as a script |
| 9 | `node --test challenges/challenge-3-processes/part-1-find-and-stop-by-port/test.mjs` | `pass 5` |
| 10 | `bash toolkit/cleanup.sh 3` | `challenge 3: clean` |

If step 1 says the stray could not start, port 3003 is already in use on your machine. That is this lesson in real life: find what holds it with step 2. Or give the script another port, for example `start-stray.sh 3013`, and use 3013 in every later step.

If you send `kill -9 PID` in step 5, `stray.exit` says `137`. Run step 1 again and use plain `kill`.

## Your script

`stop-by-port.sh PORT` does what you did by hand. It finds the PID that listens on PORT, prints it with `ps`, sends SIGTERM, and waits up to 5 seconds. It exits 0 when the process has ended. It exits 1 with `nothing listens on port PORT` when no process holds the port, and exits 1 with a message when the process is still running after 5 seconds. It never sends SIGKILL: a program that ignores SIGTERM is a bug to find, not a reason to force it.

Two commands find the PID without the extra columns:

- `lsof -t -iTCP:PORT -sTCP:LISTEN` prints only the PID of the program that listens. It works on macOS and on Linux when `lsof` is installed.
- `ss -Htlnp "sport = :PORT"` prints the listening line on Linux with no header. The PID is in `pid=NNNN`; `grep -o 'pid=[0-9]*'` and `cut -d= -f2` take it out. Module 10 teaches `ss` fully.

Careful with the first line of the script, `set -euo pipefail`: it stops the whole script when a command fails, and `lsof` and `grep` fail when nothing listens. End the command that finds the PID with `|| true`, so the script goes on and prints `nothing listens on port PORT` instead of stopping without a word.

`kill -0 PID` sends no signal at all. It only checks that the process still exists, so it is how the script waits.

## What the test does

The test picks a free port, starts its own stray there, runs your script, and checks four things: your script exits 0 and prints the PID; the port is free; `stray.exit` holds 143, not 137; and your script exits 1 with `nothing listens` on a port where nothing listens. If a test fails, the test stops the stray it started, by its PID.

## Where each number comes from

`c3.p1.exit_code` is the exit status the watcher saved when the stray ended: 143 for SIGTERM.

## Runs on

WSL2, a Linux virtual machine, a Codespace and macOS. On macOS, `ss` does not exist; use `lsof`. On Windows outside WSL, signals do not work this way, so use WSL2.
