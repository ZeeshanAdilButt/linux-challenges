#!/usr/bin/env bash
# Challenge 7, part 1: fill sandbox/c7/p1 with a tree of a known size, 200 MiB in all.
# Usage: bash make-tree.sh
# It writes only in sandbox/c7/p1, replaces what an earlier run left there, and refuses
# to start unless C7_KEEP_FREE_GB (default 2) GB would still be free after it has written.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
box="$root/sandbox/c7/p1"
total_kb=204800
keep_gb="${C7_KEEP_FREE_GB:-2}"
if [[ ! "$keep_gb" =~ ^[0-9]+$ ]]; then
  echo "C7_KEEP_FREE_GB must be a whole number of GB" >&2
  exit 2
fi
mkdir -p "$root/sandbox/c7"
free_kb=$(df -Pk "$root/sandbox/c7" | awk 'NR == 2 {print $4}')
need_kb=$(( keep_gb * 1024 * 1024 + total_kb ))
if (( free_kb < need_kb )); then
  echo "refusing to write: $(( free_kb / 1024 )) MB free here, and this needs 200 MB plus ${keep_gb} GB left over." >&2
  echo "Free some space first (chapter 11.2), or run it on a machine with more room." >&2
  exit 1
fi
# The box is always inside the repository's sandbox folder; never anything else.
case "$box" in
  "$root"/sandbox/c7/p1) rm -rf -- "$box" ;;
  *) echo "refusing to touch $box" >&2; exit 1 ;;
esac
# write PATH KB: a file of KB kibibytes of random bytes, so no file system can compress it away.
write() {
  mkdir -p "$(dirname "$box/$1")"
  head -c $(( $2 * 1024 )) /dev/urandom > "$box/$1"
}
write .cache/npm/_cacache/content-v2/big-1.tgz 61440
write .cache/npm/_cacache/content-v2/big-2.tgz 25600
for i in $(seq -w 1 20); do write ".cache/npm/_cacache/index-v5/entry-$i" 900; done
write logs/app.log 40960
write logs/app.log.1 12288
write uploads/video.mp4 30720
for i in $(seq -w 1 10); do write "uploads/photo-$i.jpg" 800; done
for i in $(seq -w 1 40); do write "node_modules/pkg-$i/index.js" 194; done
write notes.txt 32
echo "wrote 200 MB in $(find "$box" -type f | wc -l | tr -d ' ') files under sandbox/c7/p1"
