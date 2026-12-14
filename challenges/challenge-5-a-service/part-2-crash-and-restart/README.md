# Challenge 5, part 2: crash and restart

A server that runs for months will crash one day: a bug, a full disk, a library that throws. With `node server.mjs &`, a crash at 03:00 means the app is down until someone notices. With `Restart=on-failure`, systemd starts it again on its own, counts the restart and writes it down. This part crashes daftar-api on purpose and checks each of those three things. Then it shows the other side: when you ask for a stop, systemd stops it and leaves it stopped.

## The idea

systemd watches the **main process** of the unit, the one `ExecStart=` started. When it ends, systemd looks at how it ended (systemd.service(5)):

- exit code 0, or one of the signals SIGHUP, SIGINT, SIGTERM or SIGPIPE: a clean end. `on-failure` does not restart.
- any other exit code, or any other signal, such as SIGKILL: a failure. `on-failure` waits `RestartSec`, then starts it again.
- a stop or restart that you asked for with `systemctl`: never restarted, whatever `Restart=` says.

`kill -9` sends SIGKILL, which no program can catch (chapter 6.3), so it stands in for a hard crash. `NRestarts` in `systemctl --user show` counts the automatic restarts. Every line the service prints, and every line systemd writes about it, goes to the journal, which you read with `journalctl` (chapter 8.7).

When systemd stops a service, it sends SIGTERM, waits up to `TimeoutStopSec`, 90 s by default, and then sends SIGKILL (systemd.kill(5), systemd-system.conf(5)). Your daftar-api from challenge 3 stops in about a second when it gets SIGTERM, so `systemctl stop` is quick. A server that ignores SIGTERM makes every stop take 90 s.

## Steps

Part 1 must pass first. Run every command from the root of your repository.

| # | Do this | You should see |
|---|---|---|
| 1 | `systemctl --user show lnx-c5-daftar.service -p MainPID -p NRestarts` | `MainPID=` a number, and `NRestarts=0` |
| 2 | `kill -9 "$(systemctl --user show lnx-c5-daftar.service -p MainPID --value)"` | nothing |
| 3 | `systemctl --user status lnx-c5-daftar.service` within 2 s | `Active: activating (auto-restart) (Result: signal)` |
| 4 | the same command again after 3 s | `Active: active (running)` with a new `Main PID` |
| 5 | `systemctl --user show lnx-c5-daftar.service -p MainPID -p NRestarts` | a new `MainPID`, and `NRestarts=1` |
| 6 | `journalctl --user -u lnx-c5-daftar.service -n 8 --no-pager` | `Main process exited, code=killed, status=9/KILL`, then `Scheduled restart job, restart counter is at 1.`, then `Started` |
| 7 | `kill "$(systemctl --user show lnx-c5-daftar.service -p MainPID --value)"` | nothing. Predict first: will systemd start it again? |
| 8 | `systemctl --user status lnx-c5-daftar.service` | `Active: inactive (dead)`: SIGTERM is a clean end, so `on-failure` leaves it stopped |
| 9 | `systemctl --user start lnx-c5-daftar.service` | nothing; it runs again |
| 10 | `node --test challenges/challenge-5-a-service/part-2-crash-and-restart/test.mjs` | `pass 5`, `fail 0`. It takes about 10 seconds |

The test does steps 2 to 6 again by itself, then times `systemctl --user stop`, waits to see that no restart follows, and starts the service again so part 3 finds it running. The only process it sends a signal to is the main PID of `lnx-c5-daftar.service`.

## What the test checks

| Test | Checks |
|---|---|
| running before | the unit is active, has `Restart=on-failure`, and answers `/health` |
| new PID | after SIGKILL to the main PID, the unit is active again with a different main PID and answers `/health` |
| NRestarts | went up by exactly one |
| journal | `journalctl --user -u lnx-c5-daftar.service` since the crash has `status=9/KILL` and a scheduled restart |
| stop | `systemctl --user stop` returns in less than 10 s, and `RestartSec` plus 1 s later the unit is still `inactive` with an `NRestarts` that did not go up (systemd 255 sets it back to 0 when you stop the unit yourself) |

## Where each number comes from

`c5.p2.old_pid_number` and `c5.p2.new_pid_number` are the main PID before and after the crash. `c5.p2.restart_ms` is the time from SIGKILL to the first 200 from `/health` on the new process: about your `RestartSec` plus the time Node.js takes to start. `c5.p2.nrestarts_count` is `NRestarts` after the crash. `c5.p2.stop_ms` is how long `systemctl --user stop` took.

## Runs on

WSL2 with systemd on, and a Linux virtual machine. The test skips on macOS and in a Codespace. No `sudo`.
