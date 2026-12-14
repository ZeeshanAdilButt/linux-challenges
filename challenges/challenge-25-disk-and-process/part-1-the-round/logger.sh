#!/usr/bin/env bash
# lnx-c25-logger: debug logging that was left on. It ignores the polite stop signals.
# It ends by itself after two hours. Usage: logger.sh DISK
disk="$1"
trap '' TERM INT HUP
while (( SECONDS < 7200 )); do
  yes 'DEBUG cart=17 item=bread state=checked basket=ok' | head -c 524288 >> "$disk/logs/debug.log" 2>/dev/null
  sleep 0.2
done
