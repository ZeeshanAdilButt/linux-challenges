#!/usr/bin/env bash
# Challenge 7, part 1: what fills this folder?
# Usage: bash biggest.sh [FOLDER]   (default: sandbox/c7/p1)
# Print four lines, each a size and a path, the way du prints them:
#   lines 1 to 3: the three biggest files under FOLDER, biggest first
#   line 4:       the folder one level below FOLDER that holds the most space
# This version gives wrong answers. Fix TODO 1 and TODO 2.
set -euo pipefail
cd "${1:-sandbox/c7/p1}"

# TODO 1: the three biggest files. du -h prints sizes such as 900K and 60M,
# and sort -n reads only the number, so 900K comes out bigger than 60M.
find . -type f -exec du -h {} + | sort -rn | head -3

# TODO 2: the folder that holds the most space. The * does not match names
# that start with a dot, so a hidden folder is never counted here.
du -sh * | sort -rh | head -1
