#!/usr/bin/env bash
# Challenge 2, part 2: a folder that you and a second user share through a group.
# Read it first, then run it with sudo from the root of your repository:
#   sudo bash challenges/challenge-2-permissions/part-2-a-shared-group-folder/setup-team.sh
# What it changes (the README prints the undo):
#   a group lnx-c2-team, a user lnx-c2-guest with no home folder and no login shell,
#   you and lnx-c2-guest as members of lnx-c2-team, and the folder /srv/lnx-c2-team.
# You may run it again after a change: each step checks first.
set -euo pipefail
if [[ "$(id -u)" -ne 0 ]]; then
  echo "setup-team.sh changes users and groups, so it needs root. Run: sudo bash $0" >&2
  exit 1
fi
me="${SUDO_USER:-}"
if [[ -z "$me" || "$me" == root ]]; then
  echo "Run it with sudo from your own user, so it knows who you are." >&2
  exit 1
fi
group=lnx-c2-team
guest=lnx-c2-guest
dir=/srv/lnx-c2-team

if ! getent group "$group" >/dev/null; then
  echo "adding group $group"
  groupadd "$group"
fi
if ! id "$guest" >/dev/null 2>&1; then
  echo "adding user $guest (no home folder, no login shell)"
  useradd --no-create-home --shell /usr/sbin/nologin "$guest"
fi
echo "adding $me and $guest to $group"
usermod -aG "$group" "$me"
usermod -aG "$group" "$guest"
echo "making $dir"
mkdir -p "$dir"

# A forum said this makes a shared folder work. It does, for every user on the machine.
# TODO: give the folder to the group, let the group in and nobody else,
# and make new files inside belong to the group (two commands).
chmod 777 "$dir"

ls -ld "$dir"
