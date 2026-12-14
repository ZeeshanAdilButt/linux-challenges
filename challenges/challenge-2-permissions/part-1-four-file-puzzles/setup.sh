#!/usr/bin/env bash
# Challenge 2, part 1: make the four puzzles in sandbox/c2/<name> (the name is puzzles unless you give one).
# It writes only inside sandbox/c2, and it prints each file it makes with its mode.
# Usage: bash challenges/challenge-2-permissions/part-1-four-file-puzzles/setup.sh [name]
set -euo pipefail

root="$(cd "$(dirname "$0")" && while [[ ! -d toolkit && "$PWD" != / ]]; do cd ..; done; pwd)"
if [[ ! -d "$root/toolkit" ]]; then
  echo "setup.sh: cannot find the repository root (the folder that holds toolkit/)" >&2
  exit 2
fi
name="${1:-puzzles}"
if [[ ! "$name" =~ ^[a-z0-9-]+$ ]]; then
  echo "setup.sh: the name may hold only a to z, 0 to 9 and -, got: $name" >&2
  exit 2
fi
target="$root/sandbox/c2/$name"

# Start from a clean copy, but never remove what is not yours.
if [[ -e "$target" ]]; then
  if [[ -d "$target/notes" && -O "$target/notes" ]]; then chmod u+rwx "$target/notes"; fi
  if [[ -n "$(find "$target" ! -user "$(id -u)" -print 2>/dev/null | head -1)" ]]; then
    echo "setup.sh: something in $target belongs to another user, so it is left alone." >&2
    echo "Check with: ls -lR $target" >&2
    echo "Puzzle 4 fix: sudo chown -R \"\$USER\": $target/data" >&2
    exit 1
  fi
  echo "removing the old copy in $target"
  rm -rf -- "$target"
fi
mkdir -p "$target/notes"
cd "$target"

made() { printf 'made %-16s %s  %s\n' "$1" "$(ls -ld "$1" | cut -c1-10)" "$2"; }

printf '#!/usr/bin/env bash\necho "report: the script runs"\n' > report.sh
chmod 644 report.sh
made report.sh "puzzle 1: run it with ./report.sh"

printf 'DAFTAR_TOKEN=example-not-a-real-token\n' > secrets.env
chmod 644 secrets.env
made secrets.env "puzzle 2: a secret the app reads"

printf 'buy milk\n' > notes/today.txt
chmod 644 notes/today.txt
chmod 644 notes
made notes "puzzle 3: try ls notes, then cat notes/today.txt"

cat > save-note.sh <<'EOF'
#!/usr/bin/env bash
# Saves one note as a line in data/notes.log, next to this script. It writes nothing else.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p data
printf '%s %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "${1:-empty note}" >> data/notes.log
echo "saved: ${1:-empty note}"
EOF
chmod 644 save-note.sh
made save-note.sh "puzzle 4: the README says how to break it on purpose"

printf 'Leave this file as it is. The test checks that your fixes changed nothing else.\n' > keep.txt
chmod 644 keep.txt
made keep.txt "not a puzzle"

chmod 755 "$target"
echo "puzzles ready in sandbox/c2/$name"
