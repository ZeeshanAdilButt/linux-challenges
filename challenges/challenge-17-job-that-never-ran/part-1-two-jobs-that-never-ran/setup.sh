#!/usr/bin/env bash
# Challenge 17: install a cron job and a systemd user timer for the order report, from the files in
# this folder: crontab-line.txt, report.sh and lnx-c17-report.timer. Run it again after each fix.
# It writes sandbox/c17/, one marked line in your own crontab (your other lines stay), and two user
# units named lnx-c17-report in ~/.config/systemd/user. No sudo.
# Usage: bash setup.sh        (install or reinstall)
#        bash setup.sh undo   (remove the crontab line and the two units; cleanup.sh 17 removes sandbox/c17)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here" && while [[ ! -d toolkit && "$PWD" != / ]]; do cd ..; done; pwd)"
src="${LNX_C17_FROM:-$here}"
box="$root/sandbox/c17"
units="$HOME/.config/systemd/user"
MARK="# lnx-c17: challenge 17 report job, remove with: bash $here/setup.sh undo"
if [[ "$(uname -s)" != Linux ]]; then
  echo "setup.sh: challenge 17 changes your crontab and your systemd user units, so it runs on Linux only (WSL2 or a VM)." >&2
  exit 2
fi
command -v crontab >/dev/null || { echo "setup.sh: crontab is missing. Install it with: sudo apt install cron" >&2; exit 2; }

# Your crontab without the challenge 17 lines. Every other line is kept as it is.
others() { crontab -l 2>/dev/null | grep -v -e '^# lnx-c17:' -e 'sandbox/c17/report\.sh' || true; }

if [[ "${1:-}" == undo ]]; then
  echo "removing the challenge 17 lines from your crontab"
  others | crontab -
  if command -v systemctl >/dev/null && systemctl --user show-environment >/dev/null 2>&1; then
    systemctl --user disable --now lnx-c17-report.timer 2>/dev/null || true
    rm -f -- "$units/lnx-c17-report.timer" "$units/lnx-c17-report.service"
    systemctl --user daemon-reload
    echo "removed the user units lnx-c17-report.timer and lnx-c17-report.service"
  fi
  exit 0
fi

mkdir -p "$box/bin"
printf 'bread\ncake\nbread\n' > "$box/orders.txt"
printf '#!/usr/bin/env bash\n# Counts the orders of the day.\nwc -l < "%s/orders.txt" | tr -d " "\n' "$box" > "$box/bin/lnx-c17-count"
chmod 755 "$box/bin/lnx-c17-count"
cp "$src/report.sh" "$box/report.sh"
chmod 755 "$box/report.sh"
echo "copied report.sh to $box/report.sh"

line="$(sed "s#@BOX@#$box#g" "$src/crontab-line.txt" | grep -v '^\s*$' | head -n 1)"
if [[ "$line" != *"$box/report.sh"* ]]; then
  echo "setup.sh: crontab-line.txt must run @BOX@/report.sh. Get a fresh copy from the template." >&2
  exit 1
fi
{ others; echo "$MARK"; echo "$line"; } | crontab -
echo "installed in your crontab: $line"

if command -v systemctl >/dev/null && systemctl --user show-environment >/dev/null 2>&1; then
  mkdir -p "$units"
  cat > "$units/lnx-c17-report.service" <<UNIT
[Unit]
Description=Challenge 17 report

[Service]
Type=oneshot
ExecStart=/bin/bash $box/report.sh
StandardOutput=append:$box/timer.log
StandardError=append:$box/timer.log
UNIT
  cp "$src/lnx-c17-report.timer" "$units/lnx-c17-report.timer"
  systemctl --user daemon-reload
  echo "installed the user units lnx-c17-report.service and lnx-c17-report.timer (not enabled)"
else
  echo "no systemd user manager here, so the timer part is skipped (use WSL2 with systemd on, or a VM)"
fi
echo "Tip for this terminal only, so report.sh works by hand: export PATH=\"$box/bin:\$PATH\""
