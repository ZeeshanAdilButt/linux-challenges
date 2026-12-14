#!/usr/bin/env bash
# Ask the shop for /health by its name, from your machine, the way the office desk would.
# Usage: bash challenges/challenge-18-page-will-not-load/ask.sh [--save]
# Step 1 looks up shop.lnx-c18.test in part-1-the-name/hosts (reference/hosts with LNX_REFERENCE=1),
# never in /etc/hosts. Step 2 asks curl, and --resolve makes curl use that address for the name.
# It prints one line, CODE ADDRESS, as curl -w '%{http_code} %{remote_ip}' does, then what it means.
# --save also writes that line into sandbox/c18/ticket-proof.txt. It needs no sudo.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
name=shop.lnx-c18.test
port=8080
hosts="$here/part-1-the-name/hosts"
[[ -n "${LNX_REFERENCE:-}" ]] && hosts="$here/part-1-the-name/reference/hosts"
box="$root/sandbox/c18"
mkdir -p "$box"

line="$(node "$here/lookup.mjs" "$name" "$hosts")"
if [[ -z "$line" ]]; then
  echo "$name is not in part-1-the-name/hosts, so the name points nowhere: curl would say Could not resolve host (exit 6)."
  exit 6
fi
address="${line%% *}"
echo "$name is $address (from ${hosts#"$here"/})"

out="$(curl -sS -o /dev/null --connect-timeout 3 -m 5 --resolve "$name:$port:$address" \
  -w '%{http_code} %{remote_ip}' "http://$name:$port/health" 2> "$box/ask.err")"
code=$?
echo "$out"
[[ "${1:-}" == --save ]] && echo "$out" > "$box/ticket-proof.txt"
case "$code" in
  0)  echo "answered: the name, the bound address and the firewall all let the request through." ;;
  7)  cat "$box/ask.err"; echo "curl exit 7: refused. The machine answered, but nothing listens on $address:$port for you. Check ss -ltn inside the namespace." ;;
  28) cat "$box/ask.err"; echo "curl exit 28: timed out. Nothing answered at all: the address leads nowhere, or a firewall drops the packets." ;;
  *)  cat "$box/ask.err"; echo "curl exit $code: see man curl, section EXIT CODES." ;;
esac
exit "$code"
