#!/usr/bin/env bash
# undo.sh, challenge 22: stop lnx-c22-oven and remove its unit file and drop-in folder, and
# nothing else. Then run: bash toolkit/cleanup.sh 22, which removes sandbox/c22.
set -euo pipefail
unit=lnx-c22-oven.service
dir="$HOME/.config/systemd/user"
echo "stopping $unit"
systemctl --user stop "$unit" 2>/dev/null || true
for f in "$dir/$unit.d/limits.conf" "$dir/$unit"; do
  [[ -e "$f" ]] || continue
  echo "removing $f"
  rm -f -- "$f"
done
[[ -d "$dir/$unit.d" ]] && rmdir -- "$dir/$unit.d" && echo "removing $dir/$unit.d"
systemctl --user daemon-reload
systemctl --user reset-failed "$unit" 2>/dev/null || true
echo "challenge 22: undone"
