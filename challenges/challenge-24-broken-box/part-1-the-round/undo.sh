#!/usr/bin/env bash
# Challenge 24 undo: remove everything setup.sh made on this machine, and nothing else.
# Every step checks first whether there is anything to remove, so it also works after a
# half-finished setup. Run it as yourself; it asks for sudo for the steps that need it.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
box="$root/sandbox/c24"
data="$box/data"
unit_dir="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
unit="lnx-c24-notes.service"

say() { printf '%s\n' "$*"; }
stop() {
  printf 'undo.sh: %s\n' "$*" >&2
  exit 1
}

[[ "$(uname -s)" == Linux ]] || stop "this needs Linux. On macOS, setup.sh made nothing, so there is nothing to undo."
[[ "$(id -u)" -ne 0 ]] || stop "run it as yourself, not with sudo."

say "undo.sh will remove these, if they are there:"
say "  1. the user unit $unit: stop it and delete $unit_dir/$unit"
say "  2. the notes disk mounted on $data, if it is mounted  [sudo]"
say "  3. the block marked lnx-c24 in /etc/fstab, and any line that names $box/data.img  [sudo]"
say "  4. the block marked lnx-c24 in /etc/hosts, and any line that names notes.lnx-c24.test  [sudo]"
say "  5. the folder $box, with the disk file data.img in it  [sudo only if a file in it belongs to root]"
if [[ "${1:-}" != --yes ]]; then
  read -r -p "Type yes to go on: " answer
  [[ "$answer" == yes ]] || { say "Nothing changed."; exit 0; }
fi

# 1. the unit
if systemctl --user show-environment >/dev/null 2>&1; then
  systemctl --user stop "$unit" >/dev/null 2>&1 || true
  if [[ -e "$unit_dir/$unit" ]]; then
    say "removing $unit_dir/$unit"
    rm -f -- "$unit_dir/$unit"
  fi
  systemctl --user daemon-reload || true
  systemctl --user reset-failed "$unit" >/dev/null 2>&1 || true
fi

# 2. the small disk
if mountpoint -q "$data" 2>/dev/null; then
  say "unmounting $data (sudo)"
  sudo umount "$data"
fi

# 3. /etc/fstab: the block, and any line the learner added for the same disk file
if grep -q -e '^# lnx-c24 begin' -e "$box/data.img" /etc/fstab; then
  say "removing the lnx-c24 lines from /etc/fstab (sudo)"
  sudo sed -i -e '/^# lnx-c24 begin/,/^# lnx-c24 end/d' -e "\#$box/data.img#d" /etc/fstab
  sudo systemctl daemon-reload || true
fi

# 4. /etc/hosts
if grep -q -e '^# lnx-c24 begin' -e 'notes\.lnx-c24\.test' /etc/hosts; then
  say "removing the lnx-c24 lines from /etc/hosts (sudo)"
  sudo sed -i -e '/^# lnx-c24 begin/,/^# lnx-c24 end/d' -e '/notes\.lnx-c24\.test/d' /etc/hosts
fi

# 5. the folder, only under sandbox/c24
case "$box" in
  "$root"/sandbox/c24) ;;
  *) stop "refusing to remove $box" ;;
esac
if [[ -d "$box" ]]; then
  if [[ -n "$(find "$box" ! -user "$(id -un)" -print -quit 2>/dev/null)" ]]; then
    say "a file in $box belongs to another user; removing the folder with sudo"
    sudo rm -rf -- "$box"
  else
    say "removing $box"
    rm -rf -- "$box"
  fi
fi
say "challenge 24: clean"
