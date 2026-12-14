# Challenge 14: the log hunt (five questions)

Corner Books had a bad night, and the team has questions. How many errors were there? Which customer address got the most failures over four days? How many checkouts were slow? Can a vendor see the log without seeing anyone's email address? And where is last March's log? The answers are in the logs and the archives. Each one is a line of small tools, and you save those lines in `hunt.sh`, so you can run them again on tomorrow's logs. This is the same scenario as the desktop lab "The log hunt" (`linux-lab-log-hunt`), set up in your own repository.

## The idea

Nothing here is new. `grep -c` counts lines, with the case as written. Rotated logs are split over several files, and the old ones are compressed, so `zcat` (on macOS, `gzip -dc`) reads them into the same pipe. awk tests a field exactly, `$5 == 500` or `$4 == "/checkout"`, where `grep` would match the text anywhere. `sed -E 's/PATTERN/NEW/g'` replaces every match and writes to a new file, so the original stays as it is. `tar -tzf` lists an archive and `tar -xzf ARCHIVE -C FOLDER NAME` takes out one member. Chapters 3.2 to 3.6 teach each one.

## The safety rules

Everything this part writes is under `sandbox/c14/`. Clean up with `bash toolkit/cleanup.sh 14`. Nothing here needs `sudo`. Never change a log you were asked to read: a copy can be made again, the original cannot.

## The logs

`setup.sh` makes `sandbox/c14/office/logs` and `sandbox/c14/office/archive`:

| File | What it holds |
|---|---|
| `app.log` | 90 lines: `TIME LEVEL message`, with `INFO`, `WARN` and `ERROR` lines, and one or two email addresses in many of them |
| `access.log` | today: `TIME ADDRESS METHOD PATH STATUS TIMEms`, for example `2026-11-14T08:02:38Z 10.0.0.22 GET /books/42 200 82ms` |
| `access.log.1` | yesterday, the same format |
| `access.log.2.gz`, `access.log.3.gz` | two older days, compressed with gzip |
| `archive/logs-2025-q1.tar.gz`, `archive/logs-2025-q2.tar.gz` | the app logs of January to June 2025, three months in each |

## Steps

Run every command from the root of your repository, `~/linux-challenges`, unless a step says `cd`.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-14-log-hunt/part-1-five-questions/test.mjs` | `pass 1`, `fail 5`: the copies are made, and the five answers are still TODO |
| 2 | `bash challenges/challenge-14-log-hunt/part-1-five-questions/setup.sh` | `the logs are ready in sandbox/c14/office/logs` |
| 3 | `cd sandbox/c14/office/logs && ls && head -n 2 app.log access.log` | five log files, then two lines of each |
| 4 | Mission 1: `grep -c ERROR app.log`, then compare `grep -ic error app.log` | `9`, then `17`: `-i` also counts lines that only mention an error |
| 5 | Mission 2: first `awk '$5 == 500 {print $2}' access.log \| sort \| uniq -c \| sort -rn \| head -1`, then the same on all four files with `{ cat access.log access.log.1; zcat access.log.2.gz access.log.3.gz; }` | today alone, `10.0.0.7` leads with 6; over four days, `10.0.0.9` with 15 |
| 6 | Mission 3: `awk '$4 == "/checkout" && $6 + 0 >= 1000' access.log \| wc -l` | `6`. With `grep /checkout` it is 10, because `/checkout/help` matches too |
| 7 | Mission 4: `sed -E 's/[a-z0-9.]+@[a-z0-9.]+/[email]/g' app.log > ../hunt/app-for-vendor.log`, then `grep -c @ ../hunt/app-for-vendor.log` | `0`. Leave out the `g` once and see some addresses stay |
| 8 | Mission 5: `tar -tzf ../archive/logs-2025-q1.tar.gz`, then `mkdir -p ../hunt/restore` and `tar -xzf ../archive/logs-2025-q1.tar.gz -C ../hunt/restore 2025-03/app.log` | the six names in the first archive, then one file in `restore` |
| 9 | `cd ~/linux-challenges` and write the five answers into `hunt.sh`, with `"$hunt"` and `"$archive"` | |
| 10 | `node --test challenges/challenge-14-log-hunt/part-1-five-questions/test.mjs` | `pass 6`, `fail 0` |

The test runs `setup.sh` twice: `sandbox/c14/check` with the numbers above, and `sandbox/c14/check2` with other numbers. Then it runs your `hunt.sh` on both and works out every right answer itself. An answer that writes a number you typed passes the first copy and fails the second.

## Where each number comes from

| Fact | From |
|---|---|
| `c14.p1.error_lines_count` | the lines of `app.log` with `ERROR`, counted in JavaScript |
| `c14.p1.top_ip_errors_count` | the status 500 lines of the top address over four days |
| `c14.p1.slow_checkout_count` | the `/checkout` lines of today with a time of 1000 ms or more |
| `c14.p1.hidden_addresses_count` | the `@` signs in `app.log`, each one replaced in the copy |

## Runs on

WSL2, a Linux virtual machine, a Codespace and macOS. On macOS, `zcat` looks for a `.Z` file and fails with `zcat: can't stat: access.log.2.gz (access.log.2.gz.Z)`; use `gzip -dc`, which works on both, or `zgrep`. macOS `wc -l` and `uniq -c` pad numbers with spaces, and the test ignores them. `sed -i` on a Mac needs an argument after `-i`, but this part never uses it.
