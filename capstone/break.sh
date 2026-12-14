#!/usr/bin/env bash
# capstone/break.sh: set up a friend's daftar server on THIS machine and leave it broken.
#
# Learners: do not read this file before you have finished the capstone. It is the answer key
# in another form, and chapter 17.3 explains why reading it first costs you the skill the
# capstone is for: finding a cause from evidence on a machine you did not set up.
#
# Before it changes anything, it prints what it will change and asks you to type yes.
# Everything it makes is named lnx-c11 or lives under sandbox/c11, and
# bash capstone/undo.sh removes all of it.
#
# Needs: Linux with systemd and a running user manager (WSL2 with systemd, or a VM), sudo,
# node, ss (iproute2) and setsid (util-linux). Run it as yourself, never with sudo.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
box="$root/sandbox/c11"
data="$box/data"
old="$box/old-daftar"
unit_dir="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
unit="lnx-c11-daftar.service"
unit_file="$unit_dir/$unit"
port=3110
name="daftar.lnx-c11.test"
# 192.0.2.0/24 is TEST-NET-1 (RFC 5737): kept for documentation and never routed.
nowhere="192.0.2.10"
hosts_backup="/etc/hosts.lnx-c11-backup"
state="$box/.break-state"

say() { printf '%s\n' "$*"; }
stop() {
  printf 'break.sh: %s\n' "$*" >&2
  exit 1
}

# ---------------------------------------------------------------- checks first, no changes
[[ "$(uname -s)" == Linux ]] || stop "this needs Linux with systemd (WSL2 or a VM). On macOS, follow the recorded run in chapter 17.3."
[[ "$(id -u)" -ne 0 ]] || stop "run it as yourself, not with sudo. It asks for sudo itself, for the steps that need it."
command -v systemctl >/dev/null 2>&1 || stop "systemctl not found: this machine does not run systemd."
systemctl --user show-environment >/dev/null 2>&1 \
  || stop "your user manager is not running (systemctl --user failed). On WSL2, check that /etc/wsl.conf has systemd=true under [boot] (chapter 2.2)."
command -v sudo >/dev/null 2>&1 || stop "sudo not found."
command -v ss >/dev/null 2>&1 || stop "ss not found: install the package iproute2."
command -v setsid >/dev/null 2>&1 || stop "setsid not found: install the package util-linux."
node_bin="$(command -v node || true)"
[[ -n "$node_bin" ]] || stop "node not found in this shell. Run node toolkit/check-setup.mjs first."
[[ -f "$root/daftar-api/server.mjs" ]] || stop "daftar-api/server.mjs not found under $root."
if [[ -e "$box" || -e "$unit_file" ]] || grep -q '^# lnx-c11 begin' /etc/hosts; then
  stop "something from an earlier run is still here. Run bash capstone/undo.sh first."
fi
if [[ -n "$(ss -ltnH "sport = :$port")" ]]; then
  stop "port $port is already in use on this machine. Find out what holds it (ss -ltnp) before you start."
fi

# The unit names a node that is not there. Pick a path that does not exist on this machine.
wrong_node=/usr/local/bin/node
if [[ -e "$wrong_node" ]]; then
  wrong_node=/opt/lnx-c11/bin/node
fi
[[ ! -e "$wrong_node" ]] || stop "could not pick a missing path for the unit. Ask your mentor."

# ---------------------------------------------------------------- say what will change, ask
say "capstone/break.sh sets up a friend's daftar server on this machine and leaves it broken."
say "It will change these things, and nothing else:"
say ""
say "  1. Make the folder $box, with the friend's notes,"
say "     a settings file, an old copy of the app and a few old notes."
say "  2. Mount a 16 MB file system in memory (tmpfs, named lnx-c11-data) on $data.  [sudo]"
say "  3. Write a file owned by root inside that file system.  [sudo]"
say "  4. Write the user unit $unit_file, enable it and start it once."
say "  5. Start one background process, as you, from $old, listening on port $port."
say "  6. Copy /etc/hosts to $hosts_backup, then add a block of three lines marked lnx-c11 to /etc/hosts.  [sudo]"
say ""
say "bash capstone/undo.sh reverses every one of these."
say "A restart of this machine also removes 2, 3 and 5, and WSL2 may rewrite /etc/hosts when it starts,"
say "so work in one sitting, or run undo.sh and then break.sh again."
say "This list says where things change. What is wrong is for you to find."
say ""
read -r -p "Type yes to go on: " answer
if [[ "$answer" != yes ]]; then
  say "Nothing changed."
  exit 0
fi
sudo -v

trap 'echo "break.sh stopped before it finished. Run bash capstone/undo.sh to remove what it made." >&2' ERR

# ---------------------------------------------------------------- 1. the folder and its files
mkdir -p "$box" "$data" "$old" "$box/sandbox/data"

cat > "$box/FRIEND-NOTES.txt" <<EOF
Handover notes from Sami, who set up this server

Thanks for looking at it. It is broken again. Friends say their notes do not save,
and the address I gave them does not open. I changed a few things last week and
I do not remember all of them.

How it is meant to work:
- daftar-api runs as the user service lnx-c11-daftar (systemctl --user ...).
- It listens on port $port, on every address of this machine (HOST=0.0.0.0).
- Its settings are in $box/daftar.env: PORT, HOST and DATA_DIR.
- DATA_DIR is $data, a small disk of its own,
  so notes can never fill the main disk. Every note is one line in notes.log there.
- The name $name reaches this machine.
- GET / says version 1.0.0.

How to check that it works:
  curl -s http://$name:$port/
  curl -s -X POST --data 'hello from the check' http://$name:$port/note
  tail -n 1 $data/notes.log
EOF

cat > "$box/daftar.env" <<EOF
# daftar-api settings for the lnx-c11 server
PORT=$port
HOST=0.0.0.0
EOF

printf '%s\n' "water the plants on Friday" "meeting moved to Thursday" "buy rice and lentils" \
  > "$box/sandbox/data/notes.log"

cat > "$old/server.mjs" <<'EOF'
// daftar-api 0.9.0, an old copy. It answers /health and /, and has no /note.
import http from "node:http";
const port = Number(process.env.PORT ?? 3110);
const host = process.env.HOST ?? "0.0.0.0";
http.createServer((req, res) => {
  if (req.url === "/health") return res.end("ok\n");
  if (req.method === "GET" && req.url === "/") {
    res.setHeader("content-type", "application/json");
    return res.end(JSON.stringify({ app: "daftar-api", version: "0.9.0", pid: process.pid }) + "\n");
  }
  res.statusCode = 404;
  res.end("not found\n");
}).listen(port, host);
EOF

# ---------------------------------------------------------------- 2 and 3. a small disk, owned by root, and full
sudo mount -t tmpfs -o size=16m,mode=0755,uid=0,gid=0 lnx-c11-data "$data"
# dd stops with "No space left on device" when the 16 MB are used; that is the point.
sudo dd if=/dev/zero of="$data/.lnx-c11-cache" bs=1M count=32 status=none 2>/dev/null || true

# ---------------------------------------------------------------- 4. the unit
mkdir -p "$unit_dir"
cat > "$unit_file" <<EOF
[Unit]
Description=daftar-api notes service (capstone, lnx-c11)

[Service]
Type=exec
WorkingDirectory=$box
EnvironmentFile=$box/daftar.env
ExecStart=$wrong_node $root/daftar-api/server.mjs

[Install]
WantedBy=default.target
EOF
systemctl --user daemon-reload
systemctl --user enable "$unit"
systemctl --user start "$unit" 2>/dev/null || true

# ---------------------------------------------------------------- 5. an old copy that holds the port
PORT="$port" HOST=0.0.0.0 setsid nohup "$node_bin" "$old/server.mjs" >/dev/null 2>&1 </dev/null &
old_pid=""
for _ in $(seq 1 50); do
  old_pid="$(ss -ltnpH "sport = :$port" | grep -o 'pid=[0-9]*' | head -n 1 | cut -d= -f2 || true)"
  [[ -n "$old_pid" ]] && break
  sleep 0.1
done
[[ -n "$old_pid" ]] || stop "the old copy did not start on port $port. Run bash capstone/undo.sh."

# ---------------------------------------------------------------- 6. a name that points nowhere
sudo cp /etc/hosts "$hosts_backup"
block="# lnx-c11 begin (capstone; bash capstone/undo.sh removes this block)
$nowhere $name
# lnx-c11 end"
if [[ -n "$(tail -c 1 /etc/hosts)" ]]; then
  block=$'\n'"$block"
fi
printf '%s\n' "$block" | sudo tee -a /etc/hosts >/dev/null

# ---------------------------------------------------------------- remember what undo.sh and check.sh need
cat > "$state" <<EOF
boot_id=$(cat /proc/sys/kernel/random/boot_id)
old_pid=$old_pid
made=$(date -Iseconds)
EOF

trap - ERR
say ""
say "Done. The friend's server is set up on this machine, and it is broken."
say "Start where the friend left you:  cat $box/FRIEND-NOTES.txt"
say "Then use the method of chapter 17.2. Copy capstone/RUNBOOK.template.md to capstone/RUNBOOK.md"
say "and write each fault there, with its evidence, before you change anything."
say "Check your work with: bash capstone/check.sh"
