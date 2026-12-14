#!/usr/bin/env bash
# Challenge 13: remove everything setup.sh and office.sh made, and nothing else.
# It removes only names that start with lnx-c13-, and it prints each one.
# Usage: sudo bash challenges/challenge-13-permissions-office/part-1-the-office/undo.sh
set -euo pipefail
if [[ "$(id -u)" -ne 0 ]]; then
  echo "undo.sh: run it with sudo: sudo bash $0" >&2
  exit 2
fi
if [[ -e /etc/sudoers.d/lnx-c13-tomas ]]; then rm -f /etc/sudoers.d/lnx-c13-tomas; echo "removed /etc/sudoers.d/lnx-c13-tomas"; fi
if [[ -e /usr/local/bin/lnx-c13-print-queue ]]; then rm -f /usr/local/bin/lnx-c13-print-queue; echo "removed /usr/local/bin/lnx-c13-print-queue"; fi
if [[ -d /srv/lnx-c13-office ]]; then rm -r -- /srv/lnx-c13-office; echo "removed /srv/lnx-c13-office"; fi
for u in lnx-c13-maya lnx-c13-lee lnx-c13-tomas; do
  if id "$u" >/dev/null 2>&1; then userdel -r "$u" 2>/dev/null || userdel "$u"; echo "removed user $u"; fi
done
for g in lnx-c13-designers lnx-c13-printers lnx-c13-managers lnx-c13-maya lnx-c13-lee lnx-c13-tomas; do
  if getent group "$g" >/dev/null; then groupdel "$g"; echo "removed group $g"; fi
done
