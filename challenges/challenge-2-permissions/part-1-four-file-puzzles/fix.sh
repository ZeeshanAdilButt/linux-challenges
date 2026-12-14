#!/usr/bin/env bash
# Challenge 2, part 1: your fixes for puzzles 1 to 3, one command each.
# Try each fix by hand first, then write it here. The test makes a fresh copy of the
# puzzles in sandbox/c2/check and runs this file on it, so each fix must be exact.
# Puzzle 4 needs sudo, so it is not in this file: the README walks you through it.
# Usage: bash challenges/challenge-2-permissions/part-1-four-file-puzzles/fix.sh [name]
set -euo pipefail
root="$(cd "$(dirname "$0")" && while [[ ! -d toolkit && "$PWD" != / ]]; do cd ..; done; pwd)"
name="${1:-puzzles}"
if [[ ! "$name" =~ ^[a-z0-9-]+$ ]]; then
  echo "fix.sh: the name may hold only a to z, 0 to 9 and -, got: $name" >&2
  exit 2
fi
cd "$root/sandbox/c2/$name"

# Puzzle 1: ./report.sh says Permission denied. Let its owner run it, and change nothing else.
# TODO: one chmod command

# Puzzle 2: every user on the machine may read secrets.env. Only you should read and write it.
# TODO: one chmod command

# Puzzle 3: ls notes shows today.txt, but cat notes/today.txt says Permission denied.
# TODO: one chmod command
