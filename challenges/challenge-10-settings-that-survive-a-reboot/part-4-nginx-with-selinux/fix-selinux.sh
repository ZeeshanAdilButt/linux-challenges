#!/usr/bin/env bash
# Challenge 10, part 4: let nginx reach daftar-api with SELinux enforcing.
# Run it with: sudo bash challenges/challenge-10-settings-that-survive-a-reboot/part-4-nginx-with-selinux/fix-selinux.sh
#
# This is the fix a forum post gave for the 502. Do not run it as it is: it turns SELinux off
# for the whole machine until the next boot, and every program loses the safety net.
# TODO: replace the line below with the two lines that fix only what was denied:
#   one that gives the installed config file the label the policy expects,
#   and one that turns on, for good, the boolean that lets nginx connect to other ports.
set -euo pipefail
setenforce 0
