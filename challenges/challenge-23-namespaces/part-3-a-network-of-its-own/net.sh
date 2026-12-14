#!/usr/bin/env bash
# net.sh, challenge 23 part 3: make the network namespace lnx-c23-ns, join it to your machine
# with a veth pair (lnx-c23-host outside, lnx-c23-box inside), give both ends an address,
# ping across, and save the result in sandbox/c23/p3/net.txt.
# Run it as yourself; each change to the network needs sudo. Safe to run twice.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(git -C "$here" rev-parse --show-toplevel)"
out="$root/sandbox/c23/p3"
ns=lnx-c23-ns
host_if=lnx-c23-host
box_if=lnx-c23-box
mkdir -p "$out"

echo "sudo: making a network namespace and links changes your machine's network, so it needs root."
echo "      Undo: bash challenges/challenge-23-namespaces/undo.sh"
sudo -v
ip netns list | grep -qw "$ns" || sudo ip netns add "$ns"
sudo ip -n "$ns" link set lo up

# TODO: the cable. Make a veth pair, $host_if and $box_if, on your machine, then move $box_if into $ns (chapter 15.4)

sudo ip addr replace 10.123.0.1/24 dev "$host_if"
sudo ip link set "$host_if" up
sudo ip -n "$ns" addr replace 10.123.0.2/24 dev "$box_if"
sudo ip -n "$ns" link set "$box_if" up

{
  echo "ifaces_inside=$(sudo ip -n "$ns" -o link | awk -F': ' '{print $2}' | cut -d@ -f1 | sort | tr '\n' ' ' | sed 's/ $//')"
  echo "addr_inside=$(sudo ip -n "$ns" -4 -o addr show dev "$box_if" | awk '{print $4}')"
  echo "addr_host=$(ip -4 -o addr show dev "$host_if" | awk '{print $4}')"
  echo "ping=$(sudo ip netns exec "$ns" ping -c 3 -W 2 10.123.0.1 | grep 'packets transmitted' || true)"
} | tee "$out/net.txt"
echo "saved: sandbox/c23/p3/net.txt"
