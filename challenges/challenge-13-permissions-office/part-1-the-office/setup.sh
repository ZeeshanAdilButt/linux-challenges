#!/usr/bin/env bash
# Challenge 13: set up the Corner Books office on this machine. Run it with sudo, once.
# It makes only names that start with lnx-c13-, and it prints each one:
#   groups lnx-c13-printers and lnx-c13-managers
#   users lnx-c13-maya (in lnx-c13-printers) and lnx-c13-lee, with home folders and no password
#   the folder /srv/lnx-c13-office with reports/q3.txt (mode 640, group lnx-c13-managers)
#   the script /usr/local/bin/lnx-c13-print-queue
#   the tree /srv/lnx-c13-office/printing (group lnx-c13-printers), with mixed modes from an old backup
# Undo everything with: sudo bash challenges/challenge-13-permissions-office/part-1-the-office/undo.sh
# Usage: sudo bash challenges/challenge-13-permissions-office/part-1-the-office/setup.sh
set -euo pipefail
if [[ "$(uname -s)" != Linux ]]; then
  echo "setup.sh: this part needs Linux (WSL2, a virtual machine or a Codespace); see chapter 2.2" >&2
  exit 2
fi
if [[ "$(id -u)" -ne 0 ]]; then
  echo "setup.sh: run it with sudo, because it makes users and groups:" >&2
  echo "  sudo bash $0" >&2
  exit 2
fi
for cmd in useradd setfacl visudo; do
  command -v "$cmd" >/dev/null || { echo "setup.sh: $cmd is missing. On Ubuntu: sudo apt install acl sudo" >&2; exit 2; }
done
made() { echo "made $1"; }
for g in lnx-c13-printers lnx-c13-managers; do
  getent group "$g" >/dev/null || { groupadd "$g"; made "group $g"; }
done
if ! id lnx-c13-maya >/dev/null 2>&1; then useradd -m -s /bin/bash -G lnx-c13-printers lnx-c13-maya; made "user lnx-c13-maya, in lnx-c13-printers"; fi
if ! id lnx-c13-lee >/dev/null 2>&1; then useradd -m -s /bin/bash lnx-c13-lee; made "user lnx-c13-lee"; fi
mkdir -p /srv/lnx-c13-office/reports
chmod 755 /srv/lnx-c13-office /srv/lnx-c13-office/reports
printf 'Q3: 1240 books sold in 3 shops\n' > /srv/lnx-c13-office/reports/q3.txt
chown root:lnx-c13-managers /srv/lnx-c13-office/reports/q3.txt
chmod 640 /srv/lnx-c13-office/reports/q3.txt
made "/srv/lnx-c13-office/reports/q3.txt, mode 640, group lnx-c13-managers"
cat > /usr/local/bin/lnx-c13-print-queue <<'SCRIPT'
#!/usr/bin/env bash
case "${1:-}" in
  restart) echo "print queue restarted" ;;
  status) echo "print queue is idle" ;;
  *) echo "usage: lnx-c13-print-queue restart|status" >&2; exit 2 ;;
esac
SCRIPT
chmod 755 /usr/local/bin/lnx-c13-print-queue
made "/usr/local/bin/lnx-c13-print-queue"
t=/srv/lnx-c13-office/printing
mkdir -p "$t/templates/a4" "$t/jobs"
printf 'Dear customer,\n' > "$t/templates/letter.txt"
printf 'Invoice no:\n' > "$t/templates/a4/invoice.txt"
printf 'job 1 printed\n' > "$t/jobs/monday.log"
chown -R root:lnx-c13-printers "$t"
chmod 755 "$t" "$t/jobs"
chmod 700 "$t/templates"
chmod 750 "$t/templates/a4"
chmod 600 "$t/templates/letter.txt"
chmod 755 "$t/templates/a4/invoice.txt"
chmod 640 "$t/jobs/monday.log"
made "$t, 4 folders and 3 files with mixed modes, group lnx-c13-printers"
echo "the office is ready. Undo it all with: sudo bash $(dirname "$0")/undo.sh"
