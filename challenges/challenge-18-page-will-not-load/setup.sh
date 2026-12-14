#!/usr/bin/env bash
# Challenge 18: build the shop server "web" inside your own Linux, as a second machine.
# It is a network namespace, lnx-c18-web, joined to your machine by a veth pair:
#   your machine (the office desk)  lnx-c18-veth0  10.18.0.1/24
#   the shop server                 lnx-c18-veth1  10.18.0.2/24, inside lnx-c18-web
# Inside it, daftar-api listens with the HOST and PORT of part-2-the-bound-address/web.env,
# behind the rules of part-3-the-firewall/firewall.sh.
# Usage: bash challenges/challenge-18-page-will-not-load/setup.sh [--reference]
#   --reference uses the fixed files in each part's reference/ folder instead of yours.
# Run it as yourself, not with sudo in front: it asks sudo for each step and prints the step first.
# sudo is needed because only root may make a network namespace, a veth pair and firewall rules.
# Undo: bash challenges/challenge-18-page-will-not-load/undo.sh (it runs by itself when you run setup again).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
NS=lnx-c18-web
HOST_IF=lnx-c18-veth0
NS_IF=lnx-c18-veth1
HOST_IP=10.18.0.1
NS_IP=10.18.0.2
box="$root/sandbox/c18"

env_file="$here/part-2-the-bound-address/web.env"
firewall="$here/part-3-the-firewall/firewall.sh"
if [[ "${1:-}" == --reference ]]; then
  env_file="$here/part-2-the-bound-address/reference/web.env"
  firewall="$here/part-3-the-firewall/reference/firewall.sh"
fi

step() { printf '+ %s\n' "$*"; "$@"; }

if [[ "$(uname -s)" != Linux ]]; then
  echo "setup.sh needs Linux: use WSL2 or a virtual machine. On a Mac, the tests that read your files still run." >&2
  exit 1
fi
if [[ $EUID -eq 0 ]]; then
  echo "Run this script as yourself, without sudo in front. It asks sudo for each step." >&2
  exit 1
fi
for tool in ip node curl ss; do
  command -v "$tool" > /dev/null || { echo "$tool is missing. On Ubuntu: sudo apt install iproute2 curl, and Node.js from chapter 2.2." >&2; exit 1; }
done
if ! sudo sh -c 'command -v iptables' > /dev/null; then
  echo "iptables is missing. Install it with: sudo apt install iptables" >&2
  exit 1
fi
if ip netns list 2> /dev/null | grep -qw "$NS"; then
  echo "$NS exists from an earlier run, so undo it first."
  bash "$here/undo.sh"
fi

# Read HOST and PORT from the env file. daftar-api's own default for HOST is 127.0.0.1.
bind="$(sed -n 's/^HOST=//p' "$env_file" | tr -d "\"' \r" | tail -1)"
port="$(sed -n 's/^PORT=//p' "$env_file" | tr -d "\"' \r" | tail -1)"
bind="${bind:-127.0.0.1}"
port="${port:-3000}"
node="$(command -v node)"
me="$(id -un)"
mkdir -p "$box"
rm -f "$box/ss.txt" "$box/rules.txt" "$box/web.log"

echo "1. A second machine: a network namespace, and a virtual cable with two ends"
step sudo ip netns add "$NS"
step sudo ip link add "$HOST_IF" type veth peer name "$NS_IF"
step sudo ip link set "$NS_IF" netns "$NS"
echo "2. An address on each end"
step sudo ip addr add "$HOST_IP/24" dev "$HOST_IF"
step sudo ip link set "$HOST_IF" up
step sudo ip netns exec "$NS" ip addr add "$NS_IP/24" dev "$NS_IF"
step sudo ip netns exec "$NS" ip link set "$NS_IF" up
step sudo ip netns exec "$NS" ip link set lo up

echo "3. daftar-api inside $NS, as $me, with HOST=$bind PORT=$port from $(basename "$(dirname "$env_file")")/$(basename "$env_file")"
nohup sudo ip netns exec "$NS" sudo -u "$me" env HOST="$bind" PORT="$port" DATA_DIR="$box/data" \
  "$node" "$root/daftar-api/server.mjs" > "$box/web.log" 2>&1 < /dev/null &
for _ in $(seq 1 50); do
  grep -q "listening on" "$box/web.log" 2> /dev/null && break
  sleep 0.1
done
if ! grep -q "listening on" "$box/web.log" 2> /dev/null; then
  echo "daftar-api did not start inside $NS. It said:" >&2
  sed 's/^/  /' "$box/web.log" >&2
  exit 1
fi
sed 's/^/  /' "$box/web.log"

echo "4. The firewall of $NS, from $(basename "$firewall")"
step sudo ip netns exec "$NS" bash "$firewall"

echo "5. Evidence for the tests, written as you: sandbox/c18/ss.txt and sandbox/c18/rules.txt"
sudo ip netns exec "$NS" ss -ltn > "$box/ss.txt"
sudo ip netns exec "$NS" iptables -S INPUT > "$box/rules.txt"
sed 's/^/  /' "$box/ss.txt"

echo
echo "Ready. Ask the shop from your machine, by its name:"
echo "  bash challenges/challenge-18-page-will-not-load/ask.sh"
