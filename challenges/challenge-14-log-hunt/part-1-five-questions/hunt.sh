#!/usr/bin/env bash
# Challenge 14: your five answers, one command or pipeline each. Try each one by hand in
# sandbox/c14/office first, then write it here. The test runs this file on two fresh copies
# with other numbers, so use "$logs", "$archive" and "$hunt", never a number you typed.
# On macOS, zcat cannot read a .gz file: use gzip -dc, which works on Linux too.
# Usage: bash challenges/challenge-14-log-hunt/part-1-five-questions/hunt.sh [name]
set -euo pipefail
root="$(cd "$(dirname "$0")" && while [[ ! -d toolkit && "$PWD" != / ]]; do cd ..; done; pwd)"
name="${1:-office}"
if [[ ! "$name" =~ ^[a-z0-9-]+$ ]]; then
  echo "hunt.sh: the name may hold only a to z, 0 to 9 and -, got: $name" >&2
  exit 2
fi
box="$root/sandbox/c14/$name"
logs="$box/logs"
archive="$box/archive"
hunt="$box/hunt"
[[ -d "$logs" ]] || { echo "hunt.sh: $logs is missing. Run setup.sh first." >&2; exit 1; }
cd "$logs"

# Mission 1: count the lines of app.log whose level is ERROR; save the number in "$hunt/errors.txt".
# TODO

# Mission 2: the address with the most status 500 lines in all four access logs; save only the address in "$hunt/top-ip.txt".
# TODO

# Mission 3: count the requests to exactly /checkout in access.log that took 1000 ms or more; save the number in "$hunt/slow-checkout.txt".
# TODO

# Mission 4: write a copy of app.log with every email address replaced by [email] to "$hunt/app-for-vendor.log". app.log must not change.
# TODO

# Mission 5: extract only 2025-03/app.log, from the archive that holds it, into "$hunt/restore".
# TODO
