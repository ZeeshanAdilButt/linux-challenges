# Challenge 1, part 2: errors only

Your friend's app printed 1,631 lines last night. 131 of them say a note could not be saved, and those are the ones that matter. You run the app with `> night.txt` to keep its output, and the error lines still flood your screen while the file gets only the others. The error lines travel on a different stream. This part teaches you to send each stream where you want it: errors into a file, everything into one file in order, errors alone into a pipe, a copy kept on the way, and the app's exit status read at the end.

## The idea

Every program starts with three open streams. **Standard input** (0) is what it reads. **Standard output** (1) is its normal output. **Standard error** (2) is for error messages. Both 1 and 2 go to your screen by default, so they look the same, but the shell can send them to different places.

| You write | What happens |
|---|---|
| `> file` | stream 1 goes into the file, replacing what was there |
| `2> file` | stream 2 goes into the file |
| `> /dev/null` | stream 1 is thrown away |
| `> file 2>&1` | stream 1 goes into the file, then stream 2 goes wherever stream 1 goes now: the same file |
| `2>&1 > file` | stream 2 goes where stream 1 goes now, the screen; then stream 1 goes into the file |
| `a \| b` | only stream 1 of `a` goes into `b` |
| `$?` | the exit status of the last command: 0 means it worked |

The shell reads redirects from left to right, and that is why the last two rows differ. The Bash manual shows the same example with `ls > dirlist 2>&1`.

`challenges/challenge-1-one-log/busy-night.mjs` stands in for daftar-api on one busy night. It prints a request line on stream 1 for every request, and `cannot write note: <code> sandbox/data/notes.log` on stream 2 for every note it could not save, the way the real server does in `POST /note`. The code is `EACCES` (permission denied, module 4) or `ENOSPC` (no space left on the disk, module 11). It ends with exit status 1, because notes were lost. The same night prints the same lines every time.

## The safety rule

Everything this part writes goes into `sandbox/c1/`. Clean up with `bash toolkit/cleanup.sh 1`. Nothing here needs `sudo`.

## Steps

| # | Do this | You should see |
|---|---|---|
| 1 | `cd ~/linux-challenges/challenges/challenge-1-one-log/part-2-errors-only` | |
| 2 | `node ../busy-night.mjs > /dev/null` | 131 error lines on the screen: `> /dev/null` threw away only stream 1 |
| 3 | `./errors.sh p1 > /dev/null`, then `head -n 2 ../../../sandbox/c1/errors.txt` | error lines on the screen, and request lines in the file. `p1` saves the wrong stream. |
| 4 | Fix `p1` in `errors.sh`, then run `./errors.sh p1` again | nothing on the screen |
| 5 | `./errors.sh p2` | 131 error lines on the screen. `p2` has its redirects in the wrong order. |
| 6 | Fix `p2`, then write `p3`, `p4` and `p5` | |
| 7 | `./errors.sh p3` | two lines: a count and `ENOSPC`, a count and `EACCES` |
| 8 | `./errors.sh p5` | `1` |
| 9 | `cd ~/linux-challenges && node --test challenges/challenge-1-one-log/part-2-errors-only/test.mjs` | `pass 11`, `fail 0` |
| 10 | `bash toolkit/cleanup.sh 1` | `challenge 1: clean` |

Each answer runs the app as `node "$APP"` and writes into `"$OUT"`. The test runs each one on other nights too, with `C1_SEED=2` and `C1_SEED=3`, so a number you typed will not pass.

## The five answers

| Function | Task | The test checks |
|---|---|---|
| `p1` | save only the error lines in `"$OUT/errors.txt"` | nothing on the screen; the file holds exactly the error lines |
| `p2` | save both kinds of lines in `"$OUT/all.txt"`, in the order they happened | nothing on the screen; every line, in order |
| `p3` | count the error lines by code, most first | the counts, and no error line on the screen |
| `p4` | keep a copy of the error lines in `"$OUT/errors-copy.txt"` with `tee` and print how many there are | the count, and the copy |
| `p5` | run the app with nothing on the screen, then print its exit status | `1` for a night with errors, `0` for the quiet night |

## One trap for later

`node "$APP" > /dev/null 2>&1 | wc -l; echo $?` prints `0`. The status of a pipeline is the status of its last command, here `wc`, which worked. The app's 1 is lost. Module 7 shows `set -o pipefail`, which keeps it.

## Where each number comes from

| Fact | From |
|---|---|
| `c1.p2.error_lines_count` | the lines in your `errors.txt` for night 1 |
| `c1.p2.enospc_count`, `c1.p2.eacces_count` | the right counts for night 1, written when your `p3` matches them |
| `c1.p2.app_exit_code` | the exit status of night 1, written when your `p5` prints it |

## Runs on

WSL2, a Linux virtual machine, a Codespace and macOS. Redirects are the same in bash everywhere. On Ubuntu, `wc -l` and `uniq -c` pad numbers with other spaces than on macOS; the test ignores spaces.
