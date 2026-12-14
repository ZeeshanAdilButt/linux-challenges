#!/usr/bin/env bash
# lnx-c25-watchdog: starts lnx-c25-logger again whenever it is gone.
# It ends by itself after two hours. Usage: watchdog.sh DISK
here="$(cd "$(dirname "$0")" && pwd)"
disk="$1"
while (( SECONDS < 7200 )); do
  if ! pgrep -u "$(id -u)" -f '^lnx-c25-logger' >/dev/null; then
    bash -c 'exec -a lnx-c25-logger bash "$0" "$1"' "$here/logger.sh" "$disk" &
  fi
  sleep 1
done
