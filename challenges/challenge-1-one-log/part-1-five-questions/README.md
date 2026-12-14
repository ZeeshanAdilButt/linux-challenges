# Challenge 1, part 1: five questions for one log

A friend says their app was slow last night. They send you its access log, and it is too big to read line by line. You do not need to read it. You need five answers: how many requests came in, how many failed, which missing pages people asked for, when the rush came, and which requests were the slowest. Each answer is one line of small tools joined by pipes, and this part saves those lines in `answers.sh`, so you can run them again on tomorrow's log.

## The idea

Every line of the log is one request, in the format daftar-api prints (`daftar-api/server.mjs`):

```text
2026-11-14T19:42:03.118Z POST /note 500 2ms
```

Split on spaces, that is five fields: the time, the method, the path, the status and the time it took. `cut -d' ' -fN` keeps field N. `sort | uniq -c` counts equal lines, because `uniq` only counts lines that sit next to each other. `sort -rn` puts the biggest count first, and `head` keeps the top. `grep` keeps the lines you want, and `wc -l` counts lines. Chapters 3.2 to 3.4 teach each one.

`make-log.mjs` writes one day of that log, 60,000 lines. It uses a fixed seed, so everyone gets the same file and the same right answers. Three things are planted in it for you to find.

## The safety rule

Everything this part writes goes into `sandbox/c1/`. Clean up with `bash toolkit/cleanup.sh 1`. Nothing here needs `sudo`.

## Steps

Run every command from the root of your repository, unless the step says `cd`.

| # | Do this | You should see |
|---|---|---|
| 1 | `cd ~/linux-challenges` | your prompt ends in `linux-challenges` |
| 2 | `node challenges/challenge-1-one-log/make-log.mjs` | `wrote sandbox/c1/access.log: 60000 lines, 2.6 MB` |
| 3 | `node --test challenges/challenge-1-one-log/part-1-five-questions/test.mjs` | `pass 1`, `fail 5`: the log is in place, and the five answers are still TODO |
| 4 | `ls -lh sandbox/c1/access.log` then `head -n 3 sandbox/c1/access.log` | a size of `2.5M`, then three lines of the log |
| 5 | `cut -d' ' -f4 sandbox/c1/access.log \| sort \| uniq -c` | four statuses with a count each: 200, 201, 404 and 500 |
| 6 | Open `challenges/challenge-1-one-log/part-1-five-questions/answers.sh` in your editor | five functions, `q1` to `q5`, each with a TODO |
| 7 | Replace each TODO with one pipeline that reads `"$LOG"` | |
| 8 | `cd challenges/challenge-1-one-log/part-1-five-questions` then `./answers.sh q1` | one number |
| 9 | `./answers.sh q3` | three lines, a count and a path on each |
| 10 | `cd ~/linux-challenges && node --test challenges/challenge-1-one-log/part-1-five-questions/test.mjs` | `pass 6`, `fail 0` |

Try each pipeline in the terminal on `sandbox/c1/access.log` first. When it prints the right thing, copy it into its function and change the file name to `"$LOG"`. The test runs each answer twice: on your `access.log`, and on `sandbox/c1/check.log`, a smaller day with other numbers. An answer that prints a number you typed, or reads a fixed file name, passes the first run and fails the second.

If the test cannot find `sandbox/c1/access.log`, it makes it for you with the same seed.

## The five questions

| Function | Question | Prints |
|---|---|---|
| `q1` | How many requests are in the log? | one number |
| `q2` | How many requests ended with status 500? | one number |
| `q3` | Which three paths most often got status 404? | three lines: count and path, most first |
| `q4` | Which hour of the day (UTC) had the most requests? | one line: count and hour |
| `q5` | Which five requests were the slowest? | the five full lines, slowest first |

Spaces do not matter. On Ubuntu, `wc -l` and `uniq -c` pad numbers with more spaces than on macOS, so the test ignores spaces at the start of a line and treats several spaces as one.

## Where each number comes from

The test works out each right answer in JavaScript from the same file, and writes these facts after an answer passes.

| Fact | From |
|---|---|
| `c1.p1.log_size_kb` | the size of `sandbox/c1/access.log` |
| `c1.p1.requests_count` | your `q1` |
| `c1.p1.status_500_count` | your `q2` |
| `c1.p1.top_404_count` | the count on the first line of your `q3` |
| `c1.p1.busiest_hour_utc` and `c1.p1.busiest_hour_requests_count` | your `q4` |
| `c1.p1.slowest_ms` | the last field of the first line of your `q5` |

## Runs on

WSL2, a Linux virtual machine, a Codespace and macOS. macOS has the BSD versions of `wc`, `sort`, `uniq`, `cut` and `grep`. They give the same answers here; only the spaces differ, and the test accepts both.
