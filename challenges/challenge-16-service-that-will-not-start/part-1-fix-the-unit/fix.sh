#!/usr/bin/env bash
# Challenge 16: your fixes for lnx-c16-notes.service, in the order systemd meets the faults.
# Try each fix by hand first, read systemctl status after each restart, then write it here.
# The test reads this file, and on Linux it checks the service itself.
# Usage: sudo bash fix.sh
set -euo pipefail
NAME=lnx-c16-notes

# Fault 1: the status says 217/USER. Create the system user the unit asks for.
# TODO: one useradd command (a system user, no home folder, the shell /usr/sbin/nologin)

# Fault 2: the status says 203/EXEC. Let every user run the program, and only root change it.
# TODO: one chmod command on /opt/lnx-c16-notes/notes-server

# Fault 3: the journal says the program cannot read its config. Open it to the service's group only.
# TODO: one chgrp and one chmod command on /etc/lnx-c16-notes.conf

# Fault 4: systemctl is-enabled says static. Add an [Install] section, reload, enable and start.
# TODO: add [Install] and WantedBy=multi-user.target to /etc/systemd/system/lnx-c16-notes.service
# TODO: systemctl daemon-reload, then systemctl enable --now lnx-c16-notes.service

systemctl restart "$NAME.service"
systemctl --no-pager status "$NAME.service" | head -n 5
