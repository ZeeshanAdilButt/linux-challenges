#!/usr/bin/env bash
# Challenge 7, part 2: start a program that writes a 100 MB log and keeps it open.
# Usage: bash start-holder.sh [MB]   (default 100, at most 200)
# It writes only in sandbox/c7/p2: app.log (the big log), holder.pid and holder.out.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
mb="${1:-100}"
if [[ ! "$mb" =~ ^[0-9]+$ ]] || (( mb < 1 || mb > 200 )); then
  echo "usage: bash start-holder.sh [MB], with MB from 1 to 200" >&2
  exit 2
fi
box="$root/sandbox/c7/p2"
mkdir -p "$box"
free_kb=$(df -Pk "$box" | awk 'NR == 2 {print $4}')
if (( free_kb < 2 * 1024 * 1024 + mb * 1024 )); then
  echo "refusing to write: less than ${mb} MB plus 2 GB free here (chapter 11.2)." >&2
  exit 1
fi
rm -f "$box/holder.pid" "$box/holder.out"
cd "$here"
nohup node lnx-c7-holder.mjs "$box/app.log" "$mb" > "$box/holder.out" 2>&1 < /dev/null &
echo $! > "$box/holder.pid"
for _ in $(seq 1 100); do
  if grep -q "holds" "$box/holder.out" 2>/dev/null; then
    echo "A holder now keeps sandbox/c7/p2/app.log open (${mb} MB). Delete the file, then find where the space went."
    exit 0
  fi
  sleep 0.1
done
echo "The holder did not start within 10 seconds. See sandbox/c7/p2/holder.out" >&2
exit 1
