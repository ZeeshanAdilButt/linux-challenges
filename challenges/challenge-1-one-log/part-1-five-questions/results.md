# Recorded run: challenge 1, part 1

Recorded on macOS 26.6 (bash 3.2.57, Node.js 26.4.0, BSD `wc`, `sort`, `uniq`, `cut` and `grep`) on 2026-11-15, in a scratch copy of the repository, with the reference `answers.sh` copied into place. On Ubuntu the answers are the same; `wc -l` and `uniq -c` pad numbers with other spaces (GNU `uniq -c` pads counts to seven characters), and `ls -lh` has no `@` after the permissions. In the `ls -lh` line, the owner and group columns are replaced by `amina`; every other output is unchanged.

| Command | Output | Note |
|---|---|---|
| `node challenges/challenge-1-one-log/make-log.mjs` | `wrote sandbox/c1/access.log: 60000 lines, 2.6 MB` | 2,617,988 bytes; make-log counts a MB as 1,000,000 bytes |
| `node --test challenges/challenge-1-one-log/part-1-five-questions/test.mjs` (starter) | `✔ the access log is in place` / `✖ q1` ... `✖ q5` / `ℹ pass 1` / `ℹ fail 5` | the first failure says `q1 is still a TODO in answers.sh` |
| `ls -lh sandbox/c1/access.log` | `-rw-r--r--@ 1 amina  amina   2.5M Nov 15 19:53 sandbox/c1/access.log` | `ls -h` counts in units of 1,024, so 2,617,988 bytes is 2.5M |
| `file sandbox/c1/access.log` | `sandbox/c1/access.log: ASCII text` | plain text, safe to read with `head`, `tail` and `less` |
| `head -n 3 sandbox/c1/access.log` | `2026-11-14T00:00:05.905Z POST /note 201 26ms` / `2026-11-14T00:00:09.848Z GET /notes 404 2ms` / `2026-11-14T00:00:09.883Z GET /health 200 0ms` | the day starts at midnight UTC |
| `cut -d' ' -f4 sandbox/c1/access.log \| sort \| uniq -c` | `43806 200` / `8428 201` / `7433 404` / ` 333 500` | four statuses |
| `./answers.sh q1` | `   60000` | BSD `wc -l` pads the number with spaces |
| `./answers.sh q2` | `333` | |
| `./answers.sh q3` | `3702 /favicon.ico` / `1869 /notes` / ` 915 /.env` | a browser icon, a typo, and a bot looking for secrets |
| `./answers.sh q4` | `8785 19` | the rush came between 19:00 and 20:00 UTC, twice the next busiest hour (`4383 18`) |
| `./answers.sh q5` | `2026-11-14T19:34:20.329Z GET / 200 4961ms` / `2026-11-14T19:55:00.115Z GET / 200 4948ms` / `2026-11-14T19:19:02.152Z GET / 200 4920ms` / `2026-11-14T19:38:20.575Z GET / 200 4916ms` / `2026-11-14T19:55:48.172Z GET / 200 4913ms` | all five are the home page, all in the busy hour |
| `sort -k5,5 -r sandbox/c1/access.log \| head -3` | `2026-11-14T23:56:39.195Z GET / 200 9ms` (three lines like it) | without `-n`, sort compares text, and 9ms sorts above 4961ms |
| `grep ' 500 ' sandbox/c1/access.log \| head -2` | `2026-11-14T19:40:02.151Z POST /note 500 4ms` / `2026-11-14T19:40:04.406Z POST /note 500 1ms` | the failures start at 19:40 |
| `grep ' 500 ' sandbox/c1/access.log \| tail -n 1` | `2026-11-14T20:19:41.961Z POST /note 500 3ms` | and stop by 20:20 |
| `node --test challenges/challenge-1-one-log/part-1-five-questions/test.mjs` (reference) | `ℹ tests 6` / `ℹ pass 6` / `ℹ fail 0` | |

Facts written: `c1.p1.requests_count = 60000`, `c1.p1.status_500_count = 333`, `c1.p1.top_404_count = 3702`, `c1.p1.busiest_hour_utc = 19`, `c1.p1.busiest_hour_requests_count = 8785`, `c1.p1.slowest_ms = 4961`, `c1.p1.log_size_kb = 2557`.

The three planted patterns: one busy hour (19), a home page that gets slow in that hour, and `POST /note` failing with 500 from 19:40 to 20:20.
