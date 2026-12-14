#!/usr/bin/env bash
# Challenge 12: make the Corner Books machine you have never seen, in sandbox/c12/<name>
# (the name is office unless you give one). It writes only inside sandbox/c12, and it
# replaces an old copy of the same name. Nothing here needs sudo.
# Usage: bash challenges/challenge-12-find-your-way-around/part-1-six-small-jobs/setup.sh [name]
set -euo pipefail

root="$(cd "$(dirname "$0")" && while [[ ! -d toolkit && "$PWD" != / ]]; do cd ..; done; pwd)"
if [[ ! -d "$root/toolkit" ]]; then
  echo "setup.sh: cannot find the repository root (the folder that holds toolkit/)" >&2
  exit 2
fi
name="${1:-office}"
if [[ ! "$name" =~ ^[a-z0-9-]+$ ]]; then
  echo "setup.sh: the name may hold only a to z, 0 to 9 and -, got: $name" >&2
  exit 2
fi
box="$root/sandbox/c12/$name"
if [[ -e "$box" ]]; then
  echo "removing the old copy in sandbox/c12/$name"
  rm -rf -- "$box"
fi
shop="$box/bookshop"
mkdir -p "$shop/app/config" "$shop/app/releases/v1" "$shop/app/releases/v2" "$shop/old-site" \
  "$shop/data/orders" "$shop/data/exports" "$shop/.cache" "$box/desk"

# Two files called shop.conf: the live one is new, the old site's copy is from 2024.
printf 'PORT=8080\nSTOCK_FILE=data/exports/stock-2025.csv\n' > "$shop/app/config/shop.conf"
printf 'PORT=80\n' > "$shop/old-site/shop.conf"
touch -t 202410100000 "$shop/old-site/shop.conf"

# Two releases and a link called current that points at v1.
for v in 1 2; do
  printf '#!/usr/bin/env bash\necho "bookshop v%s"\n' "$v" > "$shop/app/releases/v$v/run.sh"
  chmod 755 "$shop/app/releases/v$v/run.sh"
done
ln -s releases/v1 "$shop/app/current"

# Five orders of different sizes.
n=0
for size in 640 2210 980 1500 310; do
  n=$((n + 1))
  head -c "$size" /dev/zero | tr '\0' 'x' > "$shop/data/orders/order-100$n.csv"
done

# Three files over 5 MB, one of them in a hidden folder, and one of 2 MB.
head -c 12582912 /dev/zero > "$shop/old-site/backup.tar"
head -c 8388608 /dev/zero > "$shop/data/exports/stock-2025.csv"
head -c 7340032 /dev/zero > "$shop/.cache/thumbs.bin"
head -c 2097152 /dev/zero > "$shop/data/exports/stock-2024-small.csv"

cat > "$box/HANDOVER.txt" <<'NOTE'
Welcome to Corner Books. The shop lives in the folder bookshop.
The app reads its settings from a file called shop.conf.
Please put what you find on your desk: the folder desk.
NOTE
echo "the machine is ready in sandbox/c12/$name: start with cat sandbox/c12/$name/HANDOVER.txt"
