#!/usr/bin/env bash
# Challenge 19: make the shop server's full disk in sandbox/c19, without sudo.
#   sandbox/c19/shop/uploads, orders   the shop's real data (keep it)
#   sandbox/c19/shop/.thumbs-cache     120 MiB of cached thumbnails, hidden
#   sandbox/c19/log/access.log         40 MiB, never rotated, written by the worker
#   sandbox/c19/log/debug.log          100 MiB, deleted while the worker still holds it open
# It writes about 260 MB and refuses to start unless 2 GB would still be free.
# Usage: bash challenges/challenge-19-disk-filled-up/setup.sh      Undo: bash .../undo.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
box="$root/sandbox/c19"
need_kb=$(( (2048 + 300) * 1024 ))
free_kb="$(df -Pk "$root" | awk 'NR == 2 {print $4}')"
if (( free_kb < need_kb )); then
  echo "refusing to write: $(( free_kb / 1024 )) MB free here, and 2 GB must stay free after 300 MB. Free some space first (chapter 11.2)." >&2
  exit 1
fi
bash "$here/undo.sh" > /dev/null
mkdir -p "$box/shop/uploads" "$box/shop/orders" "$box/shop/.thumbs-cache" "$box/log"
for i in $(seq 1 20); do head -c 51200 /dev/urandom > "$box/shop/uploads/cake-$i.jpg"; done
for i in $(seq 1 5); do echo "order $i: 2 bread" > "$box/shop/orders/order-$i.txt"; done
for i in $(seq 1 12); do head -c 10485760 /dev/zero > "$box/shop/.thumbs-cache/batch-$i.bin"; done
yes '203.0.113.7 - - [14/Nov/2026:02:00:00 +0000] "GET / HTTP/1.1" 200 512' | head -c 41943040 > "$box/log/access.log" || true
nohup env LNX_C19_FILL_MB=100 node "$here/lnx-c19-worker.mjs" "$box/log" > "$box/log/worker.out" 2>&1 < /dev/null &
for _ in $(seq 1 100); do [[ -s "$box/log/worker.pid" ]] && break; sleep 0.1; done
[[ -s "$box/log/worker.pid" ]] || { echo "the worker did not start:" >&2; cat "$box/log/worker.out" >&2; exit 1; }
rm "$box/log/debug.log"
echo "made sandbox/c19: a hidden 120 MiB cache in shop/, a 40 MiB access.log,"
echo "and a 100 MiB debug.log that is deleted but still held open by the worker, PID $(cat "$box/log/worker.pid")"
