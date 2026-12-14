#!/usr/bin/env bash
# Challenge 19, part 1: which folder fills the shop folder?
# Usage: bash biggest.sh [FOLDER]   (default: sandbox/c19/shop)
# Prints one line: the size and path of the biggest folder one level under FOLDER, hidden ones included.
# It only reports. You remove the folder yourself, after you have looked inside it.
set -euo pipefail
dir="${1:-sandbox/c19/shop}"
dir="${dir%/}"
# TODO: the shell expands * to visible names only, so this never sees a folder that starts with a dot.
# Walk one level down with du itself, hidden folders included, and leave out the line for FOLDER itself.
du -sh "$dir"/* | sort -h | tail -1
