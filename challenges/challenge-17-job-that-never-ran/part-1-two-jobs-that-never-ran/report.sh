#!/usr/bin/env bash
# Challenge 17: prints how many orders came in today. cron and a systemd timer both run this file.
# setup.sh copies it to sandbox/c17/report.sh; the tool lnx-c17-count lives in sandbox/c17/bin.
# It works when you run it by hand with that folder on your PATH. Make it work without.
echo "orders today: $(lnx-c17-count)"
