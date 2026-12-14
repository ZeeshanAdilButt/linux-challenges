#!/usr/bin/env bash
# apply.sh FILE, challenge 22: install FILE as the drop-in limits.conf of lnx-c22-oven, make
# systemd read it, restart the service, and print the limits systemd uses now.
# Usage: bash challenges/challenge-22-service-with-limits/apply.sh PART-FOLDER/limits.conf
set -euo pipefail
file="${1:?usage: apply.sh PART-FOLDER/limits.conf}"
unit=lnx-c22-oven.service
dir="$HOME/.config/systemd/user/$unit.d"
[[ -f "$file" ]] || { echo "apply.sh: no file $file" >&2; exit 2; }
mkdir -p "$dir"
cp "$file" "$dir/limits.conf"
echo "installed $dir/limits.conf"
systemctl --user daemon-reload
systemctl --user restart "$unit"
sleep 2
systemctl --user show -p MemoryMax -p CPUQuotaPerSecUSec -p TasksMax "$unit"
systemctl --user status "$unit" --no-pager -n 3 || true
