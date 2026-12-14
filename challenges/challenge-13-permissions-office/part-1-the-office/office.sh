#!/usr/bin/env bash
# Challenge 13: your commands for the five office missions. Try each by hand first, then
# write it here. It changes users, groups and /srv, so it runs with sudo, and it must be
# safe to run twice. Run setup.sh first.
# Usage: sudo bash challenges/challenge-13-permissions-office/part-1-the-office/office.sh
set -euo pipefail
if [[ "$(id -u)" -ne 0 ]]; then
  echo "office.sh: run it with sudo: sudo bash $0" >&2
  exit 2
fi
id lnx-c13-maya >/dev/null 2>&1 || { echo "office.sh: run setup.sh first" >&2; exit 1; }

# Mission 1: make the group lnx-c13-designers, add lnx-c13-maya to it (she keeps lnx-c13-printers),
# and create lnx-c13-tomas with a home folder, /bin/bash and the group lnx-c13-designers.
getent group lnx-c13-designers >/dev/null || groupadd lnx-c13-designers
# TODO: one usermod command for lnx-c13-maya
id lnx-c13-tomas >/dev/null 2>&1 || true # TODO: replace true with one useradd command

# Mission 2: make /srv/lnx-c13-office/designs a team folder: owner root, group lnx-c13-designers,
# setgid, everything for owner and group, nothing for others.
mkdir -p /srv/lnx-c13-office/designs
# TODO: one chown command
chmod 777 /srv/lnx-c13-office/designs # TODO: this mode is the planted fault; write the right one

# Mission 3: let lnx-c13-lee read /srv/lnx-c13-office/reports/q3.txt, and only read it, with an ACL.
# TODO: one setfacl command

# Mission 4: let lnx-c13-tomas run "/usr/local/bin/lnx-c13-print-queue restart" as root, and nothing else.
# Write the rule on the next line. The lines after it check it with visudo before it is installed.
rule='TODO: one sudoers rule'
tmp="$(mktemp)"
printf '%s\n' "$rule" > "$tmp"
if ! visudo -c -f "$tmp" >/dev/null; then
  echo "office.sh: visudo says the rule is wrong, so nothing was installed: $rule" >&2
  rm -f "$tmp"
  exit 1
fi
install -m 0440 -o root -g root "$tmp" /etc/sudoers.d/lnx-c13-tomas
rm -f "$tmp"
visudo -c

# Mission 5: fix the whole tree /srv/lnx-c13-office/printing: every folder 2775 and every file 664.
# Folders and files need different modes, so use find once for each kind.
chmod -R 775 /srv/lnx-c13-office/printing # TODO: the planted fault: every file gets an x; replace it with two find commands
