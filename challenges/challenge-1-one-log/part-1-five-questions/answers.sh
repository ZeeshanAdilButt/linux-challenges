#!/usr/bin/env bash
# Challenge 1, part 1: five questions for one log.
#
# Write each answer as ONE pipeline inside its function. Every pipeline reads the file
# named in $LOG and never a fixed file name, because the test also runs it on a second
# log with other numbers. Do not type a number you counted by hand.
#
# Try one answer from this folder:
#   ./answers.sh q1
# Check all five, from the root of your repository:
#   node --test challenges/challenge-1-one-log/part-1-five-questions/test.mjs
#
# Each line of the log: <iso time> <method> <path> <status> <ms>ms
#   2026-11-14T19:42:03.118Z POST /note 500 2ms
#   1                        2    3     4   5    (field numbers, split on spaces)

# The log in sandbox/c1 at the root of your repository, wherever you run this from.
here="$(cd "$(dirname "$0")" && pwd)"
LOG="${LOG:-$here/../../../sandbox/c1/access.log}"

# 1. How many requests are in the log? Print one number.
q1() {
  echo "TODO: q1"
}

# 2. How many requests ended with status 500? Print one number.
q2() {
  echo "TODO: q2"
}

# 3. Which three paths most often got status 404? Print count and path, most first.
q3() {
  echo "TODO: q3"
}

# 4. Which hour of the day (00 to 23, UTC) had the most requests? Print count and hour.
q4() {
  echo "TODO: q4"
}

# 5. Which five requests were the slowest? Print the five full lines, slowest first.
q5() {
  echo "TODO: q5"
}

# Run the answer named on the command line, for example: ./answers.sh q3
"$@"
