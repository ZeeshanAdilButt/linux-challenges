#!/usr/bin/env bash
# The firewall of the namespace lnx-c6-ns, copied from a teammate's hardening notes.
# setup-ns.sh runs it inside the namespace: sudo ip netns exec lnx-c6-ns bash firewall.sh
# It refuses to run anywhere else, so it can never change the rules of your own machine.
set -euo pipefail
if [[ "$(ip netns identify $$ 2>/dev/null)" != "lnx-c6-ns" ]]; then
  echo "refusing to run: this script changes firewall rules, and it is only for the namespace lnx-c6-ns." >&2
  echo "run it as: sudo ip netns exec lnx-c6-ns bash $0" >&2
  exit 1
fi
iptables -F INPUT
iptables -A INPUT -i lo -j ACCEPT
iptables -A INPUT -p icmp -j ACCEPT
iptables -A INPUT -p tcp --dport 22 -j ACCEPT
iptables -A INPUT -p tcp --dport 3000:3010 -j DROP
echo "firewall rules for lnx-c6-ns are in place"
