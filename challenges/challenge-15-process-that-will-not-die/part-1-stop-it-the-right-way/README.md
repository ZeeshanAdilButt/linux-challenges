# Challenge 15: the process that will not die

A port is busy, so a new release cannot start. You find the program that holds it and send SIGTERM, the polite stop from chapter 6.3. Nothing happens. You send SIGKILL, and a second later the port is busy again, under a new PID. Two things are true at once: the program ignores SIGTERM, and a parent starts it again whenever it ends. This is the same scenario as the desktop lab "Processes and signals" (`linux-processes-and-signals`), on your own machine.

## The idea

Nothing here is new. Chapter 6.2 gave you the path from a port to a PID, and from a PID to its parent with `ps -o pid,ppid`. Chapter 6.3 gave you the order of signals: SIGTERM first, so the program can clean up, and SIGKILL only when it does not end. What this challenge adds is the order of processes: a parent that restarts its child must stop first, or every SIGKILL is undone a second later. And you never stop a program by its name, because a name can match a program that is not the one on the port.

## The safety rules

Everything this challenge starts runs as you and writes only under `sandbox/c15/`. No `sudo`. You stop only the PIDs you found from the port. Clean up with `bash toolkit/cleanup.sh 15` after you stop the bystander by its PID (step 9).

## Missions

1. Find the PID that holds port 3015, and what it is.
2. Ask it to stop with SIGTERM, and see that it carries on.
3. Force it once with SIGKILL, and see a new PID take the port.
4. Find the parent that starts it again.
5. Write `stop.sh`: the parent first, then SIGTERM, a wait, and SIGKILL only if needed. The bystander on port 3016 keeps running.

## Steps

Run every command from the root of your repository, `~/linux-challenges`. `P` is short for `challenges/challenge-15-process-that-will-not-die/part-1-stop-it-the-right-way`.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test P/test.mjs` | `pass 3`, `fail 4`: `stop.sh` does nothing yet |
| 2 | `bash P/setup.sh` | `The orders worker holds port 3015 and will not stop. A printer queue on port 3016 must keep running.` |
| 3 | `lsof -t -iTCP:3015 -sTCP:LISTEN` (on Linux also `ss -ltnp 'sport = :3015'`) | one PID, the worker |
| 4 | `ps -o pid,ppid,stat,command -p PID` | `node lnx-c15-worker.mjs 3015 ...` and its PPID |
| 5 | `kill PID`, wait a second, then `ps -o pid,stat,command -p PID` and `cat sandbox/c15/run-3015/worker.log` | the same PID is still there, and the log says `ignored SIGTERM` |
| 6 | `kill -9 PID`, wait two seconds, then step 3 again | a new PID holds the port |
| 7 | `cat sandbox/c15/run-3015/keeper.log` and `ps -o pid,ppid,stat,command -p PPID` | `worker ended with status 137, starting it again`, and the parent is `bash lnx-c15-keeper.sh 3015 ...` |
| 8 | Fill in TODO 1 to 5 in `P/stop.sh`, then `bash P/stop.sh 3015` | `sent SIGTERM to the parent ...`, `sent SIGTERM to ...`, `sent SIGKILL to ..., 3 s after SIGTERM`, `port 3015 is free` |
| 9 | `curl -s localhost:3016`, then `kill $(cat sandbox/c15/run-3015/bystander.pid)` | `printer queue`: the bystander still ran until you stopped it, by its PID |
| 10 | `node --test P/test.mjs` | `pass 7` |

The test does not use your programs on 3015 and 3016. It starts its own copy on two free ports, runs your `stop.sh` on it, and stops what is left by PID when it ends.

## How the test checks stop.sh

It checks that `stop.sh` exits 0 and prints the PIDs of the worker and its parent, that the keeper is gone, that the port is free two seconds after `stop.sh` ended, that `worker.log` says the worker got SIGTERM and was started only once, that the bystander still answers, and that `stop.sh` has no `pkill` or `killall`.

## Where each number comes from

| Fact | From |
|---|---|
| `c15.p1.stop_ms` | how long your `stop.sh` took, in milliseconds, measured by the test. With a 3 s wait before SIGKILL, expect about 4 to 5 seconds |

## Runs on

WSL2, a Linux virtual machine, a Codespace and macOS. Nothing needs root or systemd. On macOS, `ss` does not exist, so use `lsof`; `ps -o command` works on both. The exit status of a worker ended by SIGKILL is 137 on both.
