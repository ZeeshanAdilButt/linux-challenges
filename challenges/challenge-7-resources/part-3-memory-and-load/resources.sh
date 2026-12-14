#!/usr/bin/env bash
# Challenge 7, part 3: read one process's memory, the machine's memory and the load.
# Usage: bash resources.sh PID
# Print five lines, each NAME=VALUE:
#   rss_mb=        the resident memory of PID, in MB (ps prints it in KiB)
#   available_mb=  memory available for new programs, in MB (Linux), or unknown (macOS)
#   load1=         the 1-minute load average
#   cores=         the number of cores this process may use
#   per_core=      load1 divided by cores, with two decimals
# This version gives wrong answers. Fix TODO 1 to 3.
set -euo pipefail
pid="${1:?usage: bash resources.sh PID}"

# TODO 1: ps -o rss= -p "$pid" prints the RSS in KiB. Turn it into MB (divide by 1024).
rss_mb=0

# TODO 2: this reads the column called free, memory that nobody uses at all.
# The number to watch is the column called available (chapter 11.3). Which column is it?
if [[ -r /proc/meminfo ]]; then
  available_mb=$(free -m | awk '/^Mem:/ {print $4}')
else
  available_mb=unknown   # macOS has neither free nor /proc
fi

# TODO 3: the 1-minute load is the first field of /proc/loadavg, and nproc counts the cores.
# On macOS: sysctl -n vm.loadavg prints { 1.23 1.45 1.67 }, and sysctl -n hw.ncpu the cores.
load1=0
cores=1
per_core=$(awk -v l="$load1" -v c="$cores" 'BEGIN { printf "%.2f", l / c }')

echo "rss_mb=$rss_mb"
echo "available_mb=$available_mb"
echo "load1=$load1"
echo "cores=$cores"
echo "per_core=$per_core"
