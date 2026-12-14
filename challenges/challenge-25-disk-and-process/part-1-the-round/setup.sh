#!/usr/bin/env bash
# Challenge 25 setup: a full disk and a process that will not die, for a 20-minute timed round.
#
# Do not read this file or the three scripts next to it before your round. They are the answer
# key in another form, and the round tests what you can find from evidence.
#
# Before it changes anything, it prints where it will change things and asks you to type yes
# (or pass --yes). Everything it makes is named lnx-c25 or lives under sandbox/c25, and
# bash undo.sh in this folder removes all of it. When it finishes, it starts the clock.
#
# Needs: Linux, sudo (only for the mount), pgrep (procps) and sha256sum. lsof helps but is
# not required. Run it as yourself, never with sudo.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
box="$root/sandbox/c25"
disk="$box/disk"
bin="$box/bin"

say() { printf '%s\n' "$*"; }
stop() {
  printf 'setup.sh: %s\n' "$*" >&2
  exit 1
}
mine() {
  # PIDs of my own processes whose command line starts with $1
  pgrep -u "$(id -u)" -f "^$1" || true
}

# ---------------------------------------------------------------- checks first, no changes
[[ "$(uname -s)" == Linux ]] || stop "this needs Linux (WSL2, a VM or a Codespace with sudo). On macOS, use the desktop lab or the phone path of chapter 19.3."
[[ "$(id -u)" -ne 0 ]] || stop "run it as yourself, not with sudo. It asks for sudo itself, for the mount."
[[ -d "$root/toolkit" ]] || stop "cannot find the repository root (the folder that holds toolkit/)."
for c in sudo pgrep sha256sum setsid; do
  command -v "$c" >/dev/null 2>&1 || stop "$c not found. Install it first."
done
if [[ -e "$box" || -n "$(mine lnx-c25-)" ]]; then
  stop "something from an earlier run is still here. Run bash undo.sh first."
fi

# ---------------------------------------------------------------- say where things change, ask
say "setup.sh sets up a small shop on this machine: a disk that is full, and a process that will not stop."
say "It will change these things, and nothing else:"
say ""
say "  1. Make the folder $box, with three small scripts in $bin."
say "  2. Mount a 32 MB file system in memory (tmpfs, named lnx-c25-disk) on $disk.  [sudo]"
say "  3. Write twenty unsent orders and the shop's logs on that disk."
say "  4. Start three background processes, as you, named lnx-c25-*. Each ends by itself after two hours."
say ""
say "bash undo.sh reverses every one of these. A restart of this machine removes 2, 3 and 4,"
say "with the orders on that disk, so do the round in one sitting."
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

# ---------------------------------------------------------------- 1 and 2. the folder and the small disk
mkdir -p "$disk" "$bin"
cp "$here/web.sh" "$here/logger.sh" "$here/watchdog.sh" "$bin/"
chmod 755 "$bin"/*.sh
sudo mount -t tmpfs -o "size=32m,mode=0755,uid=$(id -u),gid=$(id -g)" lnx-c25-disk "$disk"

cat > "$box/SHOP-NOTES.txt" <<EOF
From the shop owner

New orders fail with "No space left on device". The disk at $disk
is only for the shop. Orders wait in $disk/spool until the sender
picks them up, so the twenty there now are not sent yet: please do not lose them.

The shop itself is the process lnx-c25-web. Please keep it running while you fix this.
EOF

# ---------------------------------------------------------------- 3. orders and logs
mkdir -p "$disk/spool" "$disk/logs"
for i in $(seq 1 20); do
  printf '{"order": %d, "item": "bread", "qty": 2}\n' "$i" > "$disk/spool/order-$(printf %03d "$i").json"
done
(cd "$disk/spool" && sha256sum order-*.json) > "$box/.orders.sha256"
head -c 12582912 /dev/zero | tr '\0' 'a' > "$disk/logs/access.log.1"

# ---------------------------------------------------------------- 4. the processes
setsid nohup bash -c 'exec -a lnx-c25-web bash "$0" "$1"' "$bin/web.sh" "$disk" >/dev/null 2>&1 < /dev/null &
for _ in $(seq 1 30); do
  [[ -n "$(mine lnx-c25-web)" ]] && break
  sleep 0.1
done
web="$(mine lnx-c25-web | head -n 1)"
[[ -n "$web" ]] || stop "the shop did not start. Run bash undo.sh."
echo "$web" > "$box/.web.pid"
sleep 0.5
# A log rotation removed the old access log, but the shop still holds it open.
rm -f "$disk/logs/access.log.1"
setsid nohup bash -c 'exec -a lnx-c25-watchdog bash "$0" "$1"' "$bin/watchdog.sh" "$disk" >/dev/null 2>&1 < /dev/null &
for _ in $(seq 1 60); do
  use="$(df -P "$disk" | awk 'NR == 2 {print $5}' | tr -d '%')"
  [[ "$use" -ge 97 ]] && break
  sleep 0.5
done

# ---------------------------------------------------------------- start the clock
date +%s > "$box/.started"
trap - ERR
say ""
say "Done. The clock started at $(date +%H:%M:%S). You have 20 minutes."
say "Start where the owner left you:  cat $box/SHOP-NOTES.txt"
say "Check your work at any time with:"
say "  node --test challenges/challenge-25-disk-and-process/part-1-the-round/test.mjs"
