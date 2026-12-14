#!/usr/bin/env bash
# Challenge 7, part 2: who still holds a deleted file open?
# Usage: bash who-holds-it.sh [FOLDER]   (default: sandbox/c7/p2)
# Print one line for each open file under FOLDER that has been deleted:
#   PID SIZE_IN_BYTES PATH
# Print nothing, and exit 0, when there is none. Never stop anything: only report.
set -euo pipefail
dir="$(cd "${1:-sandbox/c7/p2}" && pwd -P)"

# TODO: this looks in the folder. A deleted file has no name in its folder any more,
# so ls cannot see it, and neither can du. Ask the processes instead:
#   lsof -nP +L1 lists open files whose link count is below 1, that is, deleted ones.
#   On Linux without lsof, each /proc/PID/fd/N is a link whose target ends in ' (deleted)'.
# Keep only the lines whose path starts with "$dir/".
ls -l "$dir"
