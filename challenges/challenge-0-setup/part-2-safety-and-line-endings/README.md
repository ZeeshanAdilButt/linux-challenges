# Challenge 0, part 2: safety and line endings

A classmate sends you a script. On their Windows laptop it looked fine. On your Linux it fails before the first line runs, with `cannot execute: required file not found`. Nothing is wrong with the commands in it. The file has an invisible character at the end of every line. This part shows you how to see it, how to remove it, and the safety rules every later challenge keeps.

## The idea

Windows ends each line of a text file with two characters, a carriage return and a line feed (CRLF). Linux and macOS end it with one, the line feed (LF). When Linux reads the first line of a CRLF script, `#!/bin/bash`, it looks for a program called `/bin/bash` followed by a carriage return, which `^M` stands for. No such program exists. The fix is to remove the carriage returns.

The file `.gitattributes` in this repository makes Git keep LF in every other script, and it keeps this one exactly as it is, CRLF included, so the fault happens here and only here, on purpose. That is also why this script starts with `#!/bin/bash` and not `#!/usr/bin/env bash` like the others: it gives the error message you will meet in real life.

## The safety rules

Read `SAFETY.md` once now. The short form: everything a challenge writes goes into `sandbox/`, clean up with `bash toolkit/cleanup.sh <N>`, never `rm -rf` a path you have not printed, and use `sudo` only where a README says why. `hello.sh` follows rule 1: it writes one file, `sandbox/c0/hello.txt`, and `sandbox/` is in `.gitignore`.

## Steps

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-0-setup/part-2-safety-and-line-endings/test.mjs` (from `~/linux-challenges`) | `pass 2`, `fail 2`: the line endings and the greeting |
| 2 | `cd challenges/challenge-0-setup/part-2-safety-and-line-endings` | |
| 3 | `./hello.sh` | `bash: ./hello.sh: cannot execute: required file not found` |
| 4 | `file hello.sh` | `with CRLF line terminators` |
| 5 | `cat -e hello.sh` | `^M$` at the end of every line |
| 6 | `sed -i 's/\r$//' hello.sh` (on macOS: `sed -i '' 's/\r$//' hello.sh`) | nothing |
| 7 | `file hello.sh` | no word CRLF |
| 8 | `./hello.sh` | `hello from <your user> on Linux` (or `Darwin` on a Mac) |
| 9 | `cd ~/linux-challenges && node --test challenges/challenge-0-setup/part-2-safety-and-line-endings/test.mjs` | `pass 4`, `fail 0` |
| 10 | `bash toolkit/cleanup.sh 0` | `removing folder .../sandbox/c0`, then `challenge 0: clean` |

Step 6 reads: in every line, substitute (`s`) a carriage return (`\r`) at the end of the line (`$`) with nothing, and edit the file in place (`-i`). In a Codespace, use `/workspaces/linux-challenges` wherever this table says `~/linux-challenges`.

## What the test checks

| Test | Passes when |
|---|---|
| `hello.sh has Unix line endings (no carriage return)` | the file holds no carriage return at all |
| `hello.sh may be run as a program` | its owner may execute it (`x` in `ls -l`) |
| `hello.sh runs and writes its greeting into the sandbox` | it exits with 0 and `sandbox/c0/hello.txt` starts with `hello from` |
| `the sandbox is ignored by Git, so nothing in it is committed` | `git check-ignore` matches `sandbox/c0/hello.txt` |

## Where each number comes from

`c0.p2.line_endings_name` is written by the test when hello.sh has no carriage return left.

## Runs on

WSL2, a Linux virtual machine, a Codespace and macOS. On macOS, `sed -i` needs an empty argument (`''`), zsh words the first error differently from bash, and `file` uses slightly different words.
