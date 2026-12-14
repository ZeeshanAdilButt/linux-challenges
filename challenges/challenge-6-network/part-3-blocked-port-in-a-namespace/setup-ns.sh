#!/usr/bin/env bash
# Build a small second machine inside your Linux: a network namespace lnx-c6-ns, joined to your
# machine by a veth pair, with daftar-api listening inside on 10.66.0.2:3006, behind the firewall
# rules in firewall.sh.
# Usage: bash challenges/challenge-6-network/part-3-blocked-port-in-a-namespace/setup-ns.sh [FIREWALL_SCRIPT]
# Run it as yourself, not with sudo in front: it calls sudo for each command and prints the command first.
# Undo everything with: bash challenges/challenge-6-network/part-3-blocked-port-in-a-namespace/undo.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
firewall="${1:-$here/firewall.sh}"
NS=lnx-c6-ns
HOST_IF=lnx-c6-veth0
NS_IF=lnx-c6-veth1
HOST_IP=10.66.0.1
NS_IP=10.66.0.2
PORT=3006
box="$root/sandbox/c6"

step() { printf '+ %s\n' "$*"; "$@"; }

if [[ "$(uname -s)" != "Linux" ]]; then
  echo "This part needs Linux: use WSL2 or a virtual machine. Read results.md for the recorded run." >&2
  exit 1
fi
if [[ $EUID -eq 0 ]]; then
  echo "Run this script as yourself, without sudo in front. It asks sudo for each step." >&2
  exit 1
fi
for tool in ip node curl; do
  command -v "$tool" >/dev/null || { echo "$tool is missing. On Ubuntu: sudo apt install iproute2 curl, and Node.js from chapter 2.2." >&2; exit 1; }
done
if ! sudo sh -c 'command -v iptables' >/dev/null; then
  echo "iptables is missing. Install it with: sudo apt install iptables" >&2
  exit 1
fi
if ip netns list | grep -qw "$NS"; then
  echo "$NS already exists. Undo it first: bash $here/undo.sh" >&2
  exit 1
fi
node="$(command -v node)"
me="$(id -un)"
mkdir -p "$box"

echo "1. A new network namespace, and a virtual cable with two ends"
step sudo ip netns add "$NS"
step sudo ip link add "$HOST_IF" type veth peer name "$NS_IF"
step sudo ip link set "$NS_IF" netns "$NS"
echo "2. An address on each end"
step sudo ip addr add "$HOST_IP/24" dev "$HOST_IF"
step sudo ip link set "$HOST_IF" up
step sudo ip netns exec "$NS" ip addr add "$NS_IP/24" dev "$NS_IF"
step sudo ip netns exec "$NS" ip link set "$NS_IF" up
step sudo ip netns exec "$NS" ip link set lo up

echo "3. daftar-api inside the namespace, running as $me, listening on every address there"
printf '+ %s\n' "sudo ip netns exec $NS sudo -u $me env HOST=0.0.0.0 PORT=$PORT node daftar-api/server.mjs &"
nohup sudo ip netns exec "$NS" sudo -u "$me" env HOST=0.0.0.0 PORT="$PORT" DATA_DIR="$box/data" \
  "$node" "$root/daftar-api/server.mjs" > "$box/ns-server.log" 2>&1 < /dev/null &
for _ in $(seq 1 50); do
  grep -q "listening on" "$box/ns-server.log" 2>/dev/null && break
  sleep 0.1
done
if ! grep -q "listening on" "$box/ns-server.log" 2>/dev/null; then
  echo "daftar-api did not start inside $NS. It said:" >&2
  sed 's/^/  /' "$box/ns-server.log" >&2
  exit 1
fi
sed 's/^/  /' "$box/ns-server.log"

echo "4. The namespace's firewall, from $(basename "$firewall")"
step sudo ip netns exec "$NS" bash "$firewall"

echo
echo "Ready. daftar-api listens on $NS_IP:$PORT inside $NS. Ask it from your machine:"
echo "  curl --connect-timeout 3 http://$NS_IP:$PORT/health"
