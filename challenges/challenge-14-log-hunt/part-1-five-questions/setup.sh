#!/usr/bin/env bash
# Challenge 14: make the Corner Books logs and archives in sandbox/c14/<name>
# (the name is office unless you give one). A second argument of 2 plants other numbers,
# which the test uses to check that your answers are pipelines, not numbers you typed.
# It writes only inside sandbox/c14, and it replaces an old copy of the same name.
# Usage: bash challenges/challenge-14-log-hunt/part-1-five-questions/setup.sh [name] [variant]
set -euo pipefail

root="$(cd "$(dirname "$0")" && while [[ ! -d toolkit && "$PWD" != / ]]; do cd ..; done; pwd)"
if [[ ! -d "$root/toolkit" ]]; then
  echo "setup.sh: cannot find the repository root (the folder that holds toolkit/)" >&2
  exit 2
fi
name="${1:-office}"
variant="${2:-1}"
if [[ ! "$name" =~ ^[a-z0-9-]+$ || ! "$variant" =~ ^[12]$ ]]; then
  echo "setup.sh: usage: setup.sh [name] [1 or 2]; the name may hold only a to z, 0 to 9 and -" >&2
  exit 2
fi
box="$root/sandbox/c14/$name"
if [[ -e "$box" ]]; then
  echo "removing the old copy in sandbox/c14/$name"
  rm -rf -- "$box"
fi
L="$box/logs"
A="$box/archive"
mkdir -p "$L" "$A" "$box/hunt"
export LC_ALL=C

if [[ "$variant" == 1 ]]; then
  p0="10.0.0.7:6,10.0.0.9:2,10.0.0.12:1"; p1="10.0.0.12:7,10.0.0.7:1"; p2="10.0.0.9:7"; p3="10.0.0.9:6,10.0.0.12:1"
  slowms="1000 1000 1000 1203 1450 2210 999 999"; every=10
else
  p0="10.0.0.12:5,10.0.0.7:2"; p1="10.0.0.9:6"; p2="10.0.0.7:9"; p3="10.0.0.12:1"
  slowms="1000 1500 999 2000"; every=9
fi

# access logs: TIME IP METHOD PATH STATUS MSms. Day 0 is today, 3 is the oldest.
access() {
  awk -v day="$1" -v t500="$2" -v slow="$3" -v slowms="$slowms" 'BEGIN {
    split("/ /books /books/42 /search /checkout /checkout/help", paths, " ")
    date = sprintf("2026-11-%02d", 14 - day)
    for (i = 1; i <= 240; i++) {
      s = (i % 23 == 0) ? 404 : 200
      printf "%sT%02d:%02d:%02dZ 10.0.0.%d GET %s %d %dms\n", date, 8 + int(i / 30), (i * 7) % 60, (i * 13) % 60, 20 + i % 8, paths[1 + i % 6], s, (i * 37) % 900 + 20
    }
    n = split(t500, list, ",")
    for (k = 1; k <= n; k++) { split(list[k], p, ":"); for (j = 1; j <= p[2]; j++) printf "%sT%02d:%02d:%02dZ %s POST /checkout 500 %dms\n", date, 9 + j % 9, (k * 11 + j * 5) % 60, (j * 17) % 60, p[1], 40 + j * 3 }
    if (slow) {
      m = split(slowms, ms, " ")
      for (j = 1; j <= m; j++) printf "%sT12:%02d:07Z 10.0.0.%d GET /checkout 200 %dms\n", date, j * 6, 40 + j, ms[j]
      for (j = 1; j <= 4; j++) printf "%sT13:%02d:41Z 10.0.0.%d GET /checkout/help 200 1500ms\n", date, j * 9, 50 + j
      for (j = 1; j <= 20; j++) printf "%sT14:%02d:%02dZ 10.0.0.30 GET /books 200 500ms\n", date, j * 2, j
    }
  }' | sort
}
access 0 "$p0" 1 > "$L/access.log"
access 1 "$p1" 0 > "$L/access.log.1"
access 2 "$p2" 0 | gzip -n > "$L/access.log.2.gz"
access 3 "$p3" 0 | gzip -n > "$L/access.log.3.gz"

# app.log: INFO lines with one or two email addresses, ERROR lines, and INFO and WARN lines that say error in small letters.
awk -v every="$every" 'BEGIN {
  split("maya sam lee tomas nadia omar", who, " ")
  for (i = 1; i <= 90; i++) {
    t = sprintf("2026-11-14T%02d:%02d:%02dZ", 8 + int(i * 6 / 60), (i * 6) % 60, (i * 19) % 60)
    u = who[1 + i % 6]
    if (i % every == 0) printf "%s ERROR payment failed for order %d by %s@cornerbooks.test\n", t, 2000 + i, u
    else if (i % 17 == 0) printf "%s INFO retry worked after an error on order %d\n", t, 2000 + i
    else if (i % 29 == 0) printf "%s WARN error rate above 1 percent\n", t
    else if (i % 13 == 0) printf "%s INFO gift card from %s@cornerbooks.test to %s@cornerbooks.test\n", t, u, who[1 + (i + 2) % 6]
    else printf "%s INFO order %d paid by %s@cornerbooks.test\n", t, 2000 + i, u
  }
}' > "$L/app.log"

# Archives: three months each, packed from a folder that is removed afterwards.
tmp="$box/.build"
mkdir -p "$tmp"
for m in 01 02 03 04 05 06; do
  mkdir -p "$tmp/2025-$m"
  printf '2025-%s-02T10:00:00Z INFO month opened\n2025-%s-28T18:00:00Z INFO month closed, %d orders\n' "$m" "$m" "$((300 + 10#$m * 7))" > "$tmp/2025-$m/app.log"
done
COPYFILE_DISABLE=1 tar -czf "$A/logs-2025-q1.tar.gz" -C "$tmp" 2025-01 2025-02 2025-03
COPYFILE_DISABLE=1 tar -czf "$A/logs-2025-q2.tar.gz" -C "$tmp" 2025-04 2025-05 2025-06
rm -rf -- "$tmp"
echo "the logs are ready in sandbox/c14/$name/logs, the archives in sandbox/c14/$name/archive"
