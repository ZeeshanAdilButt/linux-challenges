#!/usr/bin/env bash
# Challenge 10, part 3: print three facts about this boot, one per line, as name=value.
#   default_target=  the target this machine boots into
#   userspace_ms=    milliseconds from systemd's start to the end of the boot
#   slowest_unit=    the unit at the top of systemd-analyze blame
# Usage: bash boot-report.sh
set -euo pipefail

default_target="$(cat /etc/systemd/system/default.target 2>/dev/null || echo unknown)"

# TODO: read UserspaceTimestampMonotonic and FinishTimestampMonotonic with systemctl show,
# both in microseconds, and print the difference in milliseconds.
userspace_ms=0

slowest_unit="$(systemd-analyze blame --no-pager | tail -n 1 | awk '{print $NF}')"

printf 'default_target=%s\n' "$default_target"
printf 'userspace_ms=%s\n' "$userspace_ms"
printf 'slowest_unit=%s\n' "$slowest_unit"
