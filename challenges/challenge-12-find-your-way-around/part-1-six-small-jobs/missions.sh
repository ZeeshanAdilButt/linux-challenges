#!/usr/bin/env bash
# Challenge 12: your six commands, one for each mission. Do each mission by hand first
# in sandbox/c12/office, then write the command that did it here. The test makes a fresh
# copy in sandbox/c12/check and runs this file on it, so use "$shop" and "$desk", not a
# path you typed.
# Usage: bash challenges/challenge-12-find-your-way-around/part-1-six-small-jobs/missions.sh [name]
set -euo pipefail
root="$(cd "$(dirname "$0")" && while [[ ! -d toolkit && "$PWD" != / ]]; do cd ..; done; pwd)"
name="${1:-office}"
if [[ ! "$name" =~ ^[a-z0-9-]+$ ]]; then
  echo "missions.sh: the name may hold only a to z, 0 to 9 and -, got: $name" >&2
  exit 2
fi
box="$root/sandbox/c12/$name"
shop="$box/bookshop"
desk="$box/desk"
[[ -d "$shop" ]] || { echo "missions.sh: $shop is missing. Run setup.sh first." >&2; exit 1; }

# Mission 1: save the full path of the shop.conf that changed in the last 7 days in "$desk/config-path.txt".
# TODO: one find command

# Mission 2: save the full path of every file over 5 MB under "$shop" in "$desk/big-files.txt", one per line.
# TODO: one find command

# Mission 3: save only the name of the biggest file in "$shop/data/orders" in "$desk/largest-order.txt".
# TODO: one ls command with the sort-by-size option you found in ls --help

# Mission 4: make the symbolic link "$shop/app/current" point at releases/v2 instead of releases/v1.
# TODO: one ln command

# Mission 5: give the live shop.conf a second name, "$desk/shop.conf": a hard link, not a copy.
# TODO: one ln command

# Mission 6: pack the folder orders into "$desk/orders.tar.gz", with names that start with orders/.
# TODO: one tar command
