#!/usr/bin/env bash
# capstone/undo.sh: remove everything the capstone made on this machine.
#
# It removes what break.sh made, and it works after a half-finished run too: every step
# checks first whether there is anything to remove. Then it asks, one at a time, about
# the three things you may have added in chapter 17.4 outside this repository.
# It never removes your own files in capstone/ (RUNBOOK.md, HANDOVER.md, DEFENCE.md,
# PROBES.md, logrotate.conf), and it never disables your firewall or your SSH rule.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
box="$root/sandbox/c11"
data="$box/data"
old="$box/old-daftar"
unit_dir="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
hosts_backup="/etc/hosts.lnx-c11-backup"
sshd_dropin="/etc/ssh/sshd_config.d/00-lnx-c11-keys-only.conf"
state="$box/.break-state"
me="$(id -un)"

say() { printf '%s\n' "$*"; }
stop() {
  printf 'undo.sh: %s\n' "$*" >&2
  exit 1
}
ask() {
  local answer
  read -r -p "$1 [y/N] " answer
  [[ "$answer" == y || "$answer" == Y ]]
}

[[ "$(uname -s)" == Linux ]] || stop "this needs Linux. On macOS the capstone made nothing, so there is nothing to undo."
[[ "$(id -u)" -ne 0 ]] || stop "run it as yourself, not with sudo. It asks for sudo itself, for the steps that need it."

say "capstone/undo.sh will remove these, if they are there:"
say ""
say "  1. Every user unit named lnx-c11-*: stop it, disable it, and delete its file and its .d folder"
say "     in $unit_dir."
say "  2. The background process started from $old, by its PID, after checking its command line."
say "  3. The tmpfs mounted on $data.  [sudo]"
say "  4. The block marked lnx-c11 in /etc/hosts, any line that names daftar.lnx-c11.test,"
say "     and $hosts_backup.  [sudo]"
say "  5. The folder $box.  [sudo only if a file in it belongs to root]"
say ""
say "Then it asks about each of these, one at a time, and the answer is no unless you type y:"
say "  6. the ufw rule that allows 3110/tcp  [sudo]"
say "  7. $sshd_dropin, which turns password login back on  [sudo]"
say "  8. lines in your crontab that mention lnx-c11"
say ""
read -r -p "Type yes to go on: " answer
if [[ "$answer" != yes ]]; then
  say "Nothing changed."
  exit 0
fi

# ---------------------------------------------------------------- 1. user units
if command -v systemctl >/dev/null 2>&1 && systemctl --user show-environment >/dev/null 2>&1; then
  for file in "$unit_dir"/lnx-c11-*; do
    [[ -e "$file" ]] || continue
    u="$(basename "$file")"
    case "$u" in
      *.service | *.timer)
        say "stopping and disabling user unit $u"
        systemctl --user disable --now "$u" >/dev/null 2>&1 || true
        ;;
    esac
  done
  for file in "$unit_dir"/lnx-c11-*; do
    [[ -e "$file" ]] || continue
    case "$file" in
      "$unit_dir"/lnx-c11-*) ;;
      *) stop "refusing to remove $file" ;;
    esac
    say "removing $file"
    rm -rf -- "$file"
  done
  systemctl --user daemon-reload || true
  systemctl --user reset-failed 'lnx-c11-*' >/dev/null 2>&1 || true
else
  say "no user manager here (systemctl --user), so no user units to remove"
fi

# ---------------------------------------------------------------- 2. the old copy on the port
is_old_copy() {
  local pid=$1
  [[ -r "/proc/$pid/cmdline" ]] || return 1
  tr '\0' ' ' <"/proc/$pid/cmdline" 2>/dev/null | grep -qF "$old/server.mjs"
}
pids=()
if [[ -f "$state" ]]; then
  recorded="$(sed -n 's/^old_pid=//p' "$state" | head -n 1)"
  if [[ -n "$recorded" ]] && is_old_copy "$recorded"; then
    pids+=("$recorded")
  fi
fi
# Also look for a copy started again by hand: own processes whose command line names that exact file.
for dir in /proc/[0-9]*; do
  pid="${dir#/proc/}"
  [[ "$pid" == "$$" ]] && continue
  [[ -O "$dir" ]] || continue
  if is_old_copy "$pid"; then
    case " ${pids[*]:-} " in
      *" $pid "*) ;;
      *) pids+=("$pid") ;;
    esac
  fi
done
for pid in "${pids[@]:-}"; do
  [[ -n "$pid" ]] || continue
  say "stopping process $pid ($old/server.mjs) with SIGTERM"
  kill -TERM "$pid" 2>/dev/null || true
  for _ in $(seq 1 30); do
    kill -0 "$pid" 2>/dev/null || break
    sleep 0.1
  done
  if kill -0 "$pid" 2>/dev/null && is_old_copy "$pid"; then
    say "process $pid is still running after 3 seconds; sending SIGKILL"
    kill -KILL "$pid" 2>/dev/null || true
  fi
done

# ---------------------------------------------------------------- 3. the small disk
if [[ -d "$data" ]] && mountpoint -q "$data"; then
  say "unmounting the tmpfs on $data (sudo)"
  sudo umount "$data" || stop "could not unmount $data. Is a shell or a program still inside it? Leave the folder and run undo.sh again."
fi

# ---------------------------------------------------------------- 4. the name
if grep -q -e '^# lnx-c11 begin' -e '[[:space:]]daftar\.lnx-c11\.test\([[:space:]]\|$\)' /etc/hosts; then
  say "removing the lnx-c11 lines from /etc/hosts (sudo)"
  sudo sed -i -e '/^# lnx-c11 begin/,/^# lnx-c11 end/d' \
    -e '/[[:space:]]daftar\.lnx-c11\.test\([[:space:]]\|$\)/d' /etc/hosts
fi
if [[ -e "$hosts_backup" ]]; then
  say "removing $hosts_backup (sudo)"
  sudo rm -f -- "$hosts_backup"
fi

# ---------------------------------------------------------------- 5. the folder
if [[ -d "$box" ]]; then
  [[ "$box" == "$root/sandbox/c11" ]] || stop "refusing to remove $box"
  if mountpoint -q "$data" 2>/dev/null; then
    stop "$data is still mounted, so the folder is left in place. Close any shell that is inside it, then run undo.sh again."
  fi
  if [[ -n "$(find "$box" ! -user "$me" -print -quit 2>/dev/null)" ]]; then
    say "some files in $box belong to another user; giving them back to $me (sudo)"
    sudo chown -R "$me": -- "$box"
  fi
  chmod -R u+rwx -- "$box" 2>/dev/null || true
  say "removing folder $box"
  rm -rf -- "$box"
fi

# ---------------------------------------------------------------- 6 to 8. what you added in chapter 17.4
if command -v ufw >/dev/null 2>&1; then
  if ask "6. remove the ufw rule that allows 3110/tcp (sudo ufw delete allow 3110/tcp)? Your SSH rule stays."; then
    sudo ufw delete allow 3110/tcp || true
  fi
fi
if [[ -e "$sshd_dropin" ]]; then
  if ask "7. remove $sshd_dropin? Password login comes back after ssh restarts."; then
    sudo rm -f -- "$sshd_dropin"
    sudo systemctl restart ssh || say "restart ssh yourself: sudo systemctl restart ssh"
  fi
fi
if command -v crontab >/dev/null 2>&1 && crontab -l 2>/dev/null | grep -q 'lnx-c11'; then
  if ask "8. remove the lines in your crontab that mention lnx-c11?"; then
    { crontab -l 2>/dev/null | grep -v 'lnx-c11' || true; } | crontab -
  fi
fi

say ""
say "If you turned on lingering only for the capstone, turn it off with: sudo loginctl disable-linger $me"
say "capstone: clean"
