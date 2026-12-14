#!/usr/bin/env bash
# Challenge 26 undo: remove everything setup.sh made on this machine, and nothing else.
# Every step checks first whether there is anything to remove. Run it as yourself; it asks for sudo.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
box="$root/sandbox/c26"
srv="/srv/lnx-c26-reports"
unit="lnx-c26-reports.service"
unit_file="/etc/systemd/system/$unit"

say() { printf '%s\n' "$*"; }
stop() {
  printf 'undo.sh: %s\n' "$*" >&2
  exit 1
}

[[ "$(uname -s)" == Linux ]] || stop "this needs Linux. On macOS, setup.sh made nothing, so there is nothing to undo."
[[ "$(id -u)" -ne 0 ]] || stop "run it as yourself, not with sudo."

say "undo.sh will remove these, if they are there:"
say "  1. the system unit $unit: stop it and delete $unit_file  [sudo]"
say "  2. the folder $srv  [sudo]"
say "  3. the accounts lnx-c26-reports, lnx-c26-ben and lnx-c26-report, and the group lnx-c26-team  [sudo]"
say "  4. the folder $box"
if [[ "${1:-}" != --yes ]]; then
  read -r -p "Type yes to go on: " answer
  [[ "$answer" == yes ]] || { say "Nothing changed."; exit 0; }
fi

# 1. the unit
if [[ -e "$unit_file" ]] || systemctl list-units --all --no-legend "$unit" 2>/dev/null | grep -q .; then
  say "stopping and removing $unit (sudo)"
  sudo systemctl stop "$unit" >/dev/null 2>&1 || true
  sudo rm -f -- "$unit_file"
  sudo systemctl daemon-reload
  sudo systemctl reset-failed "$unit" >/dev/null 2>&1 || true
fi

# 2. the folder under /srv, only that one
if [[ -d "$srv" ]]; then
  say "removing $srv (sudo)"
  sudo rm -rf -- /srv/lnx-c26-reports
fi

# 3. accounts and the group, only lnx-c26 names. lnx-c26-report is the one a learner may have made.
for u in lnx-c26-ben lnx-c26-reports lnx-c26-report; do
  if getent passwd "$u" >/dev/null; then
    say "removing account $u (sudo)"
    sudo userdel --remove "$u" 2>/dev/null || sudo userdel "$u"
  fi
done
if getent group lnx-c26-team >/dev/null; then
  say "removing group lnx-c26-team (sudo); this also takes you out of it"
  sudo groupdel lnx-c26-team
fi

# 4. the folder in the sandbox
case "$box" in
  "$root"/sandbox/c26) ;;
  *) stop "refusing to remove $box" ;;
esac
if [[ -d "$box" ]]; then
  say "removing $box"
  rm -rf -- "$box"
fi
say "challenge 26: clean"
