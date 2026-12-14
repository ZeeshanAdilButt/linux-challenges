# Recorded run: challenge 1, part 2

Recorded on macOS 26.6 (bash 3.2.57, Node.js 26.4.0, BSD `wc`, `sort`, `uniq` and `cut`) on 2026-11-15, in a scratch copy of the repository, from the folder `challenges/challenge-1-one-log/part-2-errors-only`. The first rows use the starter `errors.sh`; the rest use the reference copied into place. Redirects behave the same in bash on Ubuntu; only the spaces before the numbers of `wc -l` and `uniq -c` differ.

| Command | Output | Note |
|---|---|---|
| `./errors.sh p1 > /dev/null; wc -l < ../../../sandbox/c1/errors.txt` (starter) | 131 lines of `cannot write note: EACCES sandbox/data/notes.log` and `... ENOSPC ...`, then `    1500` | the starter `p1` saved stream 1, the 1,500 request lines; the errors went to the screen |
| `head -n 2 ../../../sandbox/c1/errors.txt` (starter) | `2026-11-14T19:30:01.356Z GET /health 200 0ms` / `2026-11-14T19:30:03.285Z GET /health 200 2ms` | request lines, not errors |
| `./errors.sh p2 2>&1 \| wc -l` (starter) | `     131` | with `2>&1 > file`, the 131 error lines still reach the screen |
| `wc -l < ../../../sandbox/c1/all.txt` (starter) | `    1500` | and the file has only the request lines |
| `./errors.sh p1` | (nothing) | |
| `head -n 2 ../../../sandbox/c1/errors.txt; wc -l < ../../../sandbox/c1/errors.txt` | `cannot write note: EACCES sandbox/data/notes.log` (twice), then `     131` | |
| `./errors.sh p2` | (nothing) | |
| `sed -n '338,341p' ../../../sandbox/c1/all.txt` | `2026-11-14T19:41:57.478Z POST /note 201 18ms` / `cannot write note: EACCES sandbox/data/notes.log` / `2026-11-14T19:42:01.049Z POST /note 500 4ms` / `cannot write note: EACCES sandbox/data/notes.log` | each error line sits just before its 500 request line, in order |
| `./errors.sh p3` | `  92 ENOSPC` / `  39 EACCES` | the disk filled up after the permission problem |
| `./errors.sh p4` | `     131` | and `errors-copy.txt` holds the 131 lines |
| `./errors.sh p5` | `1` | |
| `C1_SEED=3 ./errors.sh p5` | `0` | the quiet night lost no notes |
| `node ../busy-night.mjs > /dev/null 2>&1 \| wc -l; echo $?` | `       0` / `0` | a pipeline's status is its last command's; module 6 adds `pipefail` |
| `node ../busy-night.mjs \| head -3` | 3 request lines, then error lines on the screen (22 in this run; the number depends on timing) | `head` reads only stream 1, so the errors bypass it; when `head` has its 3 lines and quits, the app stops at a later write |
| `node --test challenges/challenge-1-one-log/part-2-errors-only/test.mjs` (reference, from the root) | `ℹ tests 11` / `ℹ pass 11` / `ℹ fail 0` | |
| `bash toolkit/cleanup.sh 1` | `removing folder .../sandbox/c1` / `challenge 1: clean` | the folder path is shortened here |

Facts written: `c1.p2.error_lines_count = 131`, `c1.p2.enospc_count = 92`, `c1.p2.eacces_count = 39`, `c1.p2.app_exit_code = 1`.
