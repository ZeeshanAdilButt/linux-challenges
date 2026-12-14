#!/usr/bin/env bash
# Ask daftar-api for a path by its name, the way a browser would, but with a hosts file you control.
# Usage: bash ask.sh NAME PORT [PATH]     (PATH defaults to /health)
# Step 1 looks the name up in the hosts file next to this script (or $LNX_HOSTS) with lookup.mjs.
# Step 2 asks curl, and --resolve tells curl to use that address for the name instead of asking DNS.
# It prints what happened in plain words and exits with curl's own exit code.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
name="${1:-}"
port="${2:-}"
path="${3:-/health}"
if [[ -z "$name" || ! "$port" =~ ^[0-9]+$ ]]; then
  echo "usage: bash ask.sh NAME PORT [PATH]" >&2
  exit 2
fi
hosts="${LNX_HOSTS:-$here/hosts}"
box="$root/sandbox/c6"
mkdir -p "$box"

line="$(node "$here/lookup.mjs" "$name" "$hosts")"
found=$?
if (( found != 0 )); then
  echo "$name is not in $(basename "$hosts"), so the name points nowhere: curl would say Could not resolve host (exit 6)."
  exit 6
fi
address="${line%% *}"
echo "$name is $address (from the file $(basename "$hosts"))"

out="$(curl -sS -o /dev/null --connect-timeout 2 --resolve "$name:$port:$address" \
  -w '%{http_code} %{time_connect} %{time_total}' "http://$name:$port$path" 2> "$box/ask.err")"
code=$?
read -r status connect total <<< "$out"
ms() { awk -v s="$1" 'BEGIN { printf "%d", s * 1000 + 0.5 }'; }
if (( code == 0 )); then
  echo "GET http://$name:$port$path answered $status in $(ms "$total") ms (connected after $(ms "$connect") ms)"
  exit 0
fi
cat "$box/ask.err"
case "$code" in
  7)  echo "curl exit 7: refused or no route. Is anything listening on $address:$port? Check with ss -ltn or lsof -i :$port." ;;
  28) echo "curl exit 28: timed out. Nothing answered at all: the address may lead nowhere, or a firewall drops the packets." ;;
  *)  echo "curl exit $code: see man curl, section EXIT CODES." ;;
esac
exit "$code"
