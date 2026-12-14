#!/usr/bin/env bash
# Challenge 26 setup: a reports service that will not start and a permissions puzzle,
# for a 20-minute timed round.
#
# Do not read this file before your round. It is the answer key in another form.
#
# Before it changes anything, it prints where it will change things and asks you to type yes
# (or pass --yes). Everything it makes is named lnx-c26 or lives under sandbox/c26, and
# bash undo.sh in this folder removes all of it. When it finishes, it starts the clock.
#
# Needs: Linux with systemd as PID 1 (WSL2 with systemd, or a VM), sudo, python3, curl and sg.
# Run it as yourself, never with sudo.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
box="$root/sandbox/c26"
srv="/srv/lnx-c26-reports"
unit="lnx-c26-reports.service"
unit_file="/etc/systemd/system/$unit"
team="lnx-c26-team"
svc="lnx-c26-reports"
ben="lnx-c26-ben"
port=3126
me="$(id -un)"

say() { printf '%s\n' "$*"; }
stop() {
  printf 'setup.sh: %s\n' "$*" >&2
  exit 1
}

# ---------------------------------------------------------------- checks first, no changes
[[ "$(uname -s)" == Linux ]] || stop "this needs Linux with systemd (WSL2 or a VM). On macOS, use the desktop lab or the phone path of chapter 19.4."
[[ "$(id -u)" -ne 0 ]] || stop "run it as yourself, not with sudo. It asks for sudo itself."
[[ -d "$root/toolkit" ]] || stop "cannot find the repository root (the folder that holds toolkit/)."
[[ "$(cat /proc/1/comm 2>/dev/null)" == systemd ]] || stop "PID 1 is not systemd here, so a system service cannot run. See chapter 8.4."
for c in sudo python3 curl sg ss; do
  command -v "$c" >/dev/null 2>&1 || stop "$c not found. Install it first."
done
if [[ -e "$box" || -e "$srv" || -e "$unit_file" ]] || getent group "$team" >/dev/null || getent passwd "$svc" >/dev/null; then
  stop "something from an earlier run is still here. Run bash undo.sh first."
fi
if [[ -n "$(ss -ltnH "sport = :$port")" ]]; then
  stop "port $port is already in use. Find out what holds it (ss -ltnp) before you start."
fi

# ---------------------------------------------------------------- say where things change, ask
say "setup.sh sets up a reports service on this machine and leaves it broken."
say "It will change these things, and nothing else:"
say ""
say "  1. Make the group $team, the system account $svc and the account $ben, both in the group.  [sudo]"
say "  2. Add you ($me) to $team, so you can check the reports as a team member does.  [sudo]"
say "  3. Make the folder $srv with the app and a shared folder of reports.  [sudo]"
say "  4. Write the system unit $unit_file and start it once.  [sudo]"
say "  5. Make the folder $box, which holds only the start time and the notes."
say ""
say "bash undo.sh reverses every one of these. The round itself needs sudo too: the service and its"
say "folder belong to the system, as on a real server."
say "This list says where things change. What is wrong is for you to find."
say ""
if [[ "${1:-}" != --yes ]]; then
  read -r -p "Type yes to go on: " answer
  if [[ "$answer" != yes ]]; then
    say "Nothing changed."
    exit 0
  fi
fi
sudo -v

trap 'echo "setup.sh stopped before it finished. Run bash undo.sh to remove what it made." >&2' ERR

# ---------------------------------------------------------------- 1 and 2. the group and the accounts
sudo groupadd "$team"
sudo useradd --system --user-group --groups "$team" --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin "$svc"
sudo useradd --create-home --shell /bin/bash --groups "$team" "$ben"
sudo usermod -aG "$team" "$me"

# ---------------------------------------------------------------- 3. the app and the shared folder
sudo mkdir -p "$srv/app" "$srv/out"
sudo cp "$here/server.py" "$srv/app/server.py"
sudo chmod 755 "$srv" "$srv/app"
sudo chmod 644 "$srv/app/server.py"
sudo chown "$svc:$team" "$srv/out"
sudo chmod 2770 "$srv/out"
for d in 20261113 20261114; do
  printf 'orders: 41\nreturns: 2\n' | sudo tee "$srv/out/report-$d-090000.txt" >/dev/null
done
sudo chown "$svc:$team" "$srv"/out/*.txt
sudo chmod 640 "$srv"/out/*.txt

# ---------------------------------------------------------------- 4. the unit
sudo tee "$unit_file" >/dev/null <<EOF
[Unit]
Description=reports service (challenge 26, lnx-c26)
After=network.target

[Service]
Type=exec
User=lnx-c26-report
UMask=0077
Environment=PORT=$port HOST=127.0.0.1 OUT_DIR=$srv/out
ExecStart=/usr/bin/python3 $srv/app/server.py

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl start "$unit" >/dev/null 2>&1 || true

# ---------------------------------------------------------------- 5. notes and the clock
mkdir -p "$box"
cat > "$box/TEAM-NOTES.txt" <<EOF
From the team

The reports service on this machine does not start since the last change.
It should run as $svc, answer on 127.0.0.1:$port, and write a report into $srv/out
when it starts and on every POST to /run.

Everyone in $team, such as $ben, must be able to read every report. Nobody else may.
The old reports in that folder are fine. Please keep it that way for the new ones.

To check as a team member:  sudo -u $ben cat FILE
or, as yourself, in the group:  sg $team -c 'cat FILE'
EOF
date +%s > "$box/.started"
trap - ERR
say ""
say "Done. The clock started at $(date +%H:%M:%S). You have 20 minutes."
say "Start where the team left you:  cat $box/TEAM-NOTES.txt"
say "Check your work at any time with:"
say "  node --test challenges/challenge-26-service-and-permissions/part-1-the-round/test.mjs"
