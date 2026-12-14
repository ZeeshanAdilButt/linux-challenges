#!/usr/bin/env bash
# Challenge 24 setup: a broken notes box on THIS machine, for a 30-minute timed round.
#
# Do not read this file before your round. It is the answer key in another form, and the
# round tests what you can find from evidence on a box you did not set up.
#
# Before it changes anything, it prints where it will change things and asks you to type yes
# (or pass --yes). Everything it makes is named lnx-c24 or lives under sandbox/c24, and
# bash undo.sh in this folder removes all of it. When it finishes, it starts the clock.
#
# Needs: Linux with systemd and a running user manager (WSL2 with systemd, or a VM), sudo,
# loop devices, python3, curl, getent, ss and mkfs.ext4. Run it as yourself, never with sudo.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
box="$root/sandbox/c24"
data="$box/data"
img="$box/data.img"
app="$box/app"
unit_dir="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
unit="lnx-c24-notes.service"
port=3124
name="notes.lnx-c24.test"
# 192.0.2.0/24 is TEST-NET-1 (RFC 5737): kept for documentation and never routed.
nowhere="192.0.2.24"

say() { printf '%s\n' "$*"; }
stop() {
  printf 'setup.sh: %s\n' "$*" >&2
  exit 1
}

# ---------------------------------------------------------------- checks first, no changes
[[ "$(uname -s)" == Linux ]] || stop "this needs Linux with systemd (WSL2 or a VM). On macOS, use the desktop lab or the phone path of chapter 19.2."
[[ "$(id -u)" -ne 0 ]] || stop "run it as yourself, not with sudo. It asks for sudo itself, for the steps that need it."
[[ -d "$root/toolkit" ]] || stop "cannot find the repository root (the folder that holds toolkit/)."
systemctl --user show-environment >/dev/null 2>&1 \
  || stop "your user manager is not running (systemctl --user failed). See chapter 8.4."
# mkfs.ext4 lives in /usr/sbin; add it in case PATH lacks it.
PATH="$PATH:/usr/sbin:/sbin"
for c in sudo python3 curl getent ss sha256sum truncate mkfs.ext4 mountpoint; do
  command -v "$c" >/dev/null 2>&1 || stop "$c not found. Install it first."
done
[[ "$box" != *[[:space:]]* ]] || stop "the path $box has a space in it, and an /etc/fstab line cannot hold that as typed. Clone linux-challenges into a folder without spaces."
if [[ -e "$box" || -e "$unit_dir/$unit" ]] || grep -q '^# lnx-c24 begin' /etc/hosts /etc/fstab; then
  stop "something from an earlier run is still here. Run bash undo.sh first."
fi
if [[ -n "$(ss -ltnH "sport = :$port")" ]]; then
  stop "port $port is already in use. Find out what holds it (ss -ltnp) before you start."
fi
py="$(command -v python3)"

# ---------------------------------------------------------------- say where things change, ask
say "setup.sh sets up a small notes box on this machine and leaves it broken in four places."
say "It will change these things, and nothing else:"
say ""
say "  1. Make the folder $box, with the notes app in $app."
say "  2. Make a 16 MB ext4 file system in the file $img, mount it once on $data"
say "     through a loop device, write the notes on it, give one file to root, and unmount it.  [sudo]"
say "  3. Give the empty folder $data to root, as a mount point under /srv would be.  [sudo]"
say "  4. Write the user unit $unit_dir/$unit and start it once."
say "  5. Add a block of three lines marked lnx-c24 to /etc/fstab, with noauto and nofail,"
say "     so it is never mounted at boot and can never stop a boot.  [sudo]"
say "  6. Add a block of three lines marked lnx-c24 to /etc/hosts.  [sudo]"
say ""
say "bash undo.sh reverses every one of these. The notes are kept in the file $img,"
say "so a restart of this machine loses nothing, but the clock keeps running."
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

# ---------------------------------------------------------------- 1. the folder and the app
mkdir -p "$data" "$app"
cp "$here/server.py" "$app/server.py"

cat > "$box/OWNER-NOTES.txt" <<EOF
From the owner of the notes box

Friends say their notes do not save, and the address I gave them does not open:
  http://$name:$port/

How it is meant to work:
- The notes app runs as the user service $unit (systemctl --user ...).
- It listens on 127.0.0.1, port $port.
- Every note is one line in $data/notes.log, on a small disk of its own,
  the file $img, mounted on $data by its line in /etc/fstab.
- The name $name reaches this machine.

How to check that it works:
  curl -s http://$name:$port/health
  curl -s -X POST --data 'hello from the check' http://$name:$port/note
EOF

# ---------------------------------------------------------------- 2 and 3. a small disk in a file, a root-owned log
truncate -s 16M "$img"
mkfs.ext4 -q -F -m 0 -L lnx-c24-data "$img"
sudo mount -o loop "$img" "$data"
sudo chown "$(id -u):$(id -g)" "$data"
printf '%s\n' "buy rice and lentils" "call the landlord on Monday" "water the plants on Friday" > "$data/notes.log"
head -n 3 "$data/notes.log" | sha256sum | cut -d' ' -f1 > "$box/.first3.sha256"
sudo chown root:root "$data/notes.log"
sync
sudo umount "$data"
sudo chown root:root "$data"
sudo chmod 755 "$data"

# ---------------------------------------------------------------- 4. the unit
mkdir -p "$unit_dir"
cat > "$unit_dir/$unit" <<EOF
[Unit]
Description=notes service (challenge 24, lnx-c24)

[Service]
Type=exec
Environment=PORT=$port HOST=127.0.0.1
Environment="DATA_DIR=$data"
ExecStart=$py $app/sever.py

[Install]
WantedBy=default.target
EOF
systemctl --user daemon-reload
systemctl --user start "$unit" >/dev/null 2>&1 || true

# ---------------------------------------------------------------- 5. an fstab line with one wrong word
# noauto: never mounted at boot; nofail: a failure never stops a boot. undo.sh removes the block.
fstab="# lnx-c24 begin (challenge 24; bash undo.sh removes this block)
$img $data etx4 loop,noauto,nofail 0 0
# lnx-c24 end"
if [[ -n "$(tail -c 1 /etc/fstab)" ]]; then
  fstab=$'\n'"$fstab"
fi
printf '%s\n' "$fstab" | sudo tee -a /etc/fstab >/dev/null
sudo systemctl daemon-reload

# ---------------------------------------------------------------- 6. a name that points nowhere
block="# lnx-c24 begin (challenge 24; bash undo.sh removes this block)
$nowhere $name
# lnx-c24 end"
if [[ -n "$(tail -c 1 /etc/hosts)" ]]; then
  block=$'\n'"$block"
fi
printf '%s\n' "$block" | sudo tee -a /etc/hosts >/dev/null

# ---------------------------------------------------------------- start the clock
date +%s > "$box/.started"
trap - ERR
say ""
say "Done. The clock started at $(date +%H:%M:%S). You have 30 minutes."
say "Start where the owner left you:  cat $box/OWNER-NOTES.txt"
say "Check your work at any time with:"
say "  node --test challenges/challenge-24-broken-box/part-1-the-round/test.mjs"
