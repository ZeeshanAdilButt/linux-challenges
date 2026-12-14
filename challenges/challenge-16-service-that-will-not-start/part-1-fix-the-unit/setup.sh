#!/usr/bin/env bash
# Challenge 16: install a system service, lnx-c16-notes.service, that fails three ways, and that is
# not set to start at boot. Run it with sudo: it writes to /opt, /etc and /etc/systemd/system.
# It writes only names that start with lnx-c16-, and "undo" removes every one of them.
# Usage: sudo bash setup.sh        (install the broken service)
#        sudo bash setup.sh undo   (remove the service, its files and the user lnx-c16-notes)
set -euo pipefail
NAME=lnx-c16-notes
UNIT=/etc/systemd/system/$NAME.service
APP=/opt/$NAME
CONF=/etc/$NAME.conf
if [[ "$(id -u)" != 0 ]]; then
  echo "setup.sh: run it with sudo, because it installs a system service: sudo bash $0 ${1:-}" >&2
  exit 2
fi
if [[ "$(cat /proc/1/comm 2>/dev/null)" != systemd ]]; then
  echo "setup.sh: PID 1 is not systemd here, so there is no system service manager. Use WSL2 with systemd on, or a virtual machine." >&2
  exit 2
fi

if [[ "${1:-}" == undo ]]; then
  echo "stopping and disabling $NAME.service"
  systemctl disable --now "$NAME.service" 2>/dev/null || true
  for p in "$UNIT" "$CONF" "$APP"; do
    [[ -e "$p" ]] || continue
    echo "removing $p"
    rm -r -- "$p"
  done
  systemctl daemon-reload
  if id "$NAME" >/dev/null 2>&1; then
    echo "removing user $NAME"
    userdel "$NAME"
  fi
  echo "challenge 16: removed"
  exit 0
fi

mkdir -p "$APP/www"
cat > "$APP/notes-server" <<'SCRIPT'
#!/bin/bash
# daftar's little cousin: serves one page of notes on 127.0.0.1.
conf=/etc/lnx-c16-notes.conf
if [ ! -r "$conf" ]; then
  echo "notes-server: cannot read $conf as user $(id -un)" >&2
  exit 1
fi
. "$conf"
echo "notes-server: serving /opt/lnx-c16-notes/www on 127.0.0.1:$PORT"
exec python3 -m http.server --bind 127.0.0.1 --directory /opt/lnx-c16-notes/www "$PORT"
SCRIPT
chmod 644 "$APP/notes-server"
echo '<h1>lnx-c16 notes</h1>' > "$APP/www/index.html"
chmod 755 "$APP" "$APP/www"
chmod 644 "$APP/www/index.html"
printf 'PORT=3166\nNOTES_TOKEN=example-not-a-real-token\n' > "$CONF"
chmod 600 "$CONF"
cat > "$UNIT" <<'UNIT'
[Unit]
Description=Challenge 16 notes service

[Service]
Type=exec
User=lnx-c16-notes
ExecStart=/opt/lnx-c16-notes/notes-server
UNIT
systemctl daemon-reload
systemctl start "$NAME.service" 2>/dev/null || true
echo "installed $UNIT, $APP and $CONF"
echo "$NAME.service is $(systemctl is-active "$NAME.service" || true). Read why with: systemctl status $NAME.service"
