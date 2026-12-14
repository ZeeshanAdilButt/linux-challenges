# Challenge 3, part 2: a server that stops cleanly

Every time you stop daftar-api, something asks it to stop: you with Ctrl+C, a script with `kill`, systemd in module 8, Docker later. If a request is running at that moment, a user gets an error instead of an answer, and a note may be half written. A server that stops cleanly finishes the work it has started, takes no new work, and exits with code 0. You add that to daftar-api in this part, and you measure how long the stop takes.

## The idea

When SIGTERM arrives, Node.js runs its default action: it ends the process at once, and your shell reports 143. A request that was running gets no answer. If you install a listener with `process.on('SIGTERM', ...)`, the default action is removed, and your function decides what happens. A clean stop has three steps:

1. `server.close(callback)`: stop listening, so new connections are refused. The callback runs when the last connection has closed.
2. Let running requests finish. A client that uses keep-alive may keep its connection open after the answer, and `server.close` waits for it, so close idle connections with `server.closeIdleConnections()`, and again each time an answer has been sent.
3. Exit with code 0 when everything is done (`process.exitCode = 0` in the callback), or with 1 if requests are still running after `DRAIN_MS` milliseconds (default 2000). Use a timer with `.unref()`, so the timer itself does not keep the process alive.

## The file you edit

This part has no starter file of its own. You edit `daftar-api/server.mjs` at the root of your repository. Find the comment that starts with `Challenge 3, part 2` and write your handler under it. Change nothing else in the file.

## Steps

Run every command from the root of your repository.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-3-processes/part-2-clean-shutdown/test.mjs` | `pass 1`, `fail 3`: the slow request gets `ECONNRESET` and the server ends by SIGTERM |
| 2 | `PORT=3004 node daftar-api/server.mjs &` | `daftar-api 1.0.0 listening on 127.0.0.1:3004 (pid NNNN)` |
| 3 | `curl -s -o /dev/null -w 'slow: %{http_code}\n' 'localhost:3004/slow?ms=1500' &` | nothing yet |
| 4 | `kill -TERM %1` within one second | `slow: 000` (no answer) and `Terminated` |
| 5 | Write the handler in `daftar-api/server.mjs` | |
| 6 | Steps 2 to 4 again | `daftar-api got SIGTERM`, then `slow: 200`, then `daftar-api stopped cleanly` |
| 7 | `node --test challenges/challenge-3-processes/part-2-clean-shutdown/test.mjs` | `pass 4` |
| 8 | `node -e "console.log(require('./facts.json')['c3.p2.stop_ms'])"` | your stop time in milliseconds |
| 9 | `bash toolkit/cleanup.sh 3` | `challenge 3: clean` |

In step 4, `%1` means job 1 of this shell, the server. If `jobs` shows the server under another number, use that one, or use its PID.

## What the test does

The test picks a free port and starts `node daftar-api/server.mjs` there. It sends `GET /slow?ms=1500`, waits 300 ms, and sends SIGTERM to the server. Then it checks four things: the server answered `/health`; the slow request still got 200; 200 ms after SIGTERM the server is still running but refuses a new connection; and the server exits with code 0, not by the signal and not with 143, in less than 2.5 s.

## Where each number comes from

`c3.p2.stop_ms` is the time from SIGTERM to the end of the process, measured by the test. The slow request had about 1200 ms left when SIGTERM arrived, so a clean stop takes a little more than that. `c3.p2.exit_code` is the exit code, 0.

## Runs on

WSL2, a Linux virtual machine, a Codespace and macOS. On Windows outside WSL, Node.js cannot receive a real SIGTERM, so use WSL2.
