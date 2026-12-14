#!/usr/bin/env bash
# Challenge 25 undo: stop the lnx-c25 processes by PID, unmount the small disk and remove
# sandbox/c25. Nothing else. Run it as yourself; it asks for sudo for the unmount.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
box="$root/sandbox/c25"
disk="$box/disk"

say() { printf '%s\n' "$*"; }
stop() {
  printf 'undo.sh: %s\n' "$*" >&2
  exit 1
}
mine() {
  pgrep -u "$(id -u)" -f "^$1" || true
}

[[ "$(uname -s)" == Linux ]] || stop "this needs Linux. On macOS, setup.sh made nothing, so there is nothing to undo."
[[ "$(id -u)" -ne 0 ]] || stop "run it as yourself, not with sudo."

say "undo.sh will remove these, if they are there:"
say "  1. your processes named lnx-c25-watchdog, lnx-c25-logger and lnx-c25-web, by PID"
say "  2. the tmpfs mounted on $disk  [sudo]"
say "  3. the folder $box"
if [[ "${1:-}" != --yes ]]; then
  read -r -p "Type yes to go on: " answer
  [[ "$answer" == yes ]] || { say "Nothing changed."; exit 0; }
fi

# 1. The watchdog first, so it cannot start the logger again. The logger ignores SIGTERM, so it gets SIGKILL.
for name in lnx-c25-watchdog lnx-c25-logger lnx-c25-web; do
  for pid in $(mine "$name"); do
    say "stopping $name, PID $pid"
    if [[ "$name" == lnx-c25-logger ]]; then kill -KILL "$pid" 2>/dev/null || true; else kill "$pid" 2>/dev/null || true; fi
  done
  sleep 0.5
done
for pid in $(mine lnx-c25-); do
  say "forcing PID $pid"
  kill -KILL "$pid" 2>/dev/null || true
done

# 2. the small disk
if mountpoint -q "$disk" 2>/dev/null; then
  say "unmounting $disk (sudo)"
  sudo umount "$disk"
fi

# 3. the folder, only under sandbox/c25
case "$box" in
  "$root"/sandbox/c25) ;;
  *) stop "refusing to remove $box" ;;
esac
if [[ -d "$box" ]]; then
  say "removing $box"
  rm -rf -- "$box"
fi
say "challenge 25: clean"
