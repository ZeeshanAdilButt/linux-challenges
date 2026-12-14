#!/usr/bin/env bash
# lnx-c25-web: the shop. Like many servers, it keeps its access log open on fd 3.
# It ends by itself after two hours. Usage: web.sh DISK
disk="$1"
exec 3>>"$disk/logs/access.log.1"
while (( SECONDS < 7200 )); do sleep 5; done
