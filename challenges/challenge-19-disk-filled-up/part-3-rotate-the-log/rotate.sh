#!/usr/bin/env bash
# Challenge 19, part 3: run your logrotate rule once, now, as yourself.
# Usage: bash rotate.sh [-d] [CONF] [LOGDIR]   (defaults: logrotate.conf next to this script, sandbox/c19/log)
#   -d is logrotate's dry run: it prints what it would do and changes nothing.
# It writes the rule with the real folder in place of @LOGDIR@ to sandbox/c19/logrotate.conf (mode 644,
# because logrotate refuses a rule others may change), and keeps its state in sandbox/c19/logrotate.state,
# so it needs no root. Without -d it adds -f, which rotates now even if a day has not passed.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
mode=-f
if [[ "${1:-}" == -d ]]; then mode=-d; shift; fi
conf="${1:-$here/logrotate.conf}"
logdir="$(cd "${2:-$root/sandbox/c19/log}" && pwd -P)"
command -v logrotate > /dev/null || { echo "logrotate is missing. On Ubuntu: sudo apt install logrotate. macOS has no logrotate." >&2; exit 3; }
chmod 755 "$logdir"
out="$root/sandbox/c19/logrotate.conf"
sed "s|@LOGDIR@|$logdir|g" "$conf" > "$out"
chmod 644 "$out"
echo "+ logrotate $mode -s sandbox/c19/logrotate.state sandbox/c19/logrotate.conf"
logrotate "$mode" -s "$root/sandbox/c19/logrotate.state" "$out"
