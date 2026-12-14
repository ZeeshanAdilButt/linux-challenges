#!/usr/bin/env bash
# capstone/check.sh: check the capstone server and your files.
#
#   bash capstone/check.sh            the six faults (chapter 17.3) and RUNBOOK.md
#   bash capstone/check.sh --harden   also the hardening (chapter 17.4) and HANDOVER.md
#   bash capstone/check.sh --defence  also DEFENCE.md and PROBES.md (chapter 17.5)
#   bash capstone/check.sh --all      everything
#
# It reads, and changes one thing only: it posts one test note to the service, which
# adds a line to sandbox/c11/data/notes.log. It never uses sudo. Each line says what a
# healthy server looks like; a FAIL line says where to look next, not what is wrong.
# A mentor scores the rubric (capstone/rubric.md); this script confirms what a script can.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/.." && pwd)"
box="$root/sandbox/c11"
data="$box/data"
old="$box/old-daftar"
unit="lnx-c11-daftar.service"
nightly="lnx-c11-nightly"
port=3110
name="daftar.lnx-c11.test"
state="$box/.break-state"
runbook="$here/RUNBOOK.md"
handover="$here/HANDOVER.md"
me="$(id -un)"

want_harden=0
want_defence=0
for arg in "$@"; do
  case "$arg" in
    --harden) want_harden=1 ;;
    --defence) want_defence=1 ;;
    --all) want_harden=1; want_defence=1 ;;
    *) echo "usage: bash capstone/check.sh [--harden] [--defence] [--all]" >&2; exit 2 ;;
  esac
done

if [[ "$(uname -s)" != Linux ]]; then
  echo "check.sh needs Linux with systemd (WSL2 or a VM). On macOS, follow the recorded runs in chapters 17.3 to 17.5." >&2
  exit 2
fi
if ! systemctl --user show-environment >/dev/null 2>&1; then
  echo "your user manager is not running (systemctl --user failed). Check systemd first (chapter 8.4)." >&2
  exit 2
fi

ok_count=0
fail_count=0
section_ok=0
section_total=0
line() {
  # line ok|fail "what healthy looks like" "where to look next"
  section_total=$((section_total + 1))
  if [[ "$1" == ok ]]; then
    ok_count=$((ok_count + 1))
    section_ok=$((section_ok + 1))
    printf '  ok    %s\n' "$2"
  elif [[ "$1" == skip ]]; then
    section_total=$((section_total - 1))
    printf '  skip  %s\n' "$2"
    [[ -z "${3:-}" ]] || printf '        %s\n' "$3"
  else
    fail_count=$((fail_count + 1))
    printf '  FAIL  %s\n' "$2"
    [[ -z "${3:-}" ]] || printf '        next: %s\n' "$3"
  fi
}
section() {
  section_ok=0
  section_total=0
  printf '\n%s\n' "$1"
}

printf 'capstone check on %s, %s\n' "$(hostname)" "$(date '+%Y-%m-%d %H:%M')"

if [[ ! -d "$box" ]]; then
  echo "sandbox/c11 is not there. Run bash capstone/break.sh first (chapter 17.3)." >&2
  exit 1
fi
if [[ -f "$state" ]]; then
  made_boot="$(sed -n 's/^boot_id=//p' "$state" | head -n 1)"
  if [[ -n "$made_boot" && "$made_boot" != "$(cat /proc/sys/kernel/random/boot_id)" ]]; then
    echo "warning: this machine has restarted since break.sh ran. A restart removes some faults by itself,"
    echo "         so lines below may pass without your fix. Run bash capstone/undo.sh, then break.sh, and start again."
  fi
fi

# ---------------------------------------------------------------- facts about the service
active="$(systemctl --user is-active "$unit" 2>/dev/null || true)"
main_pid="$(systemctl --user show -p MainPID --value "$unit" 2>/dev/null || echo 0)"
[[ "$main_pid" =~ ^[0-9]+$ ]] || main_pid=0
exec_path="$(systemctl --user show -p ExecStart --value "$unit" 2>/dev/null | sed -n 's/^{ path=\([^ ;]*\).*/\1/p' | head -n 1 || true)"
workdir="$(systemctl --user show -p WorkingDirectory --value "$unit" 2>/dev/null || true)"

old_pids=""
for dir in /proc/[0-9]*; do
  pid="${dir#/proc/}"
  [[ "$pid" == "$$" ]] && continue
  [[ -O "$dir" && -r "$dir/cmdline" ]] || continue
  if tr '\0' ' ' <"$dir/cmdline" 2>/dev/null | grep -qF "$old/server.mjs"; then
    old_pids="$old_pids $pid"
  fi
done
old_pids="${old_pids# }"

# ---------------------------------------------------------------- the six faults
section "The six faults (chapter 17.3)"

# 1. the data folder
owner="$(stat -c %U "$data" 2>/dev/null || echo '?')"
mode="$(stat -c %a "$data" 2>/dev/null || echo '?')"
if [[ "$owner" == "$me" && "$mode" =~ ^[0-7]+$ ]] && (( (8#$mode & 2) == 0 )); then
  line ok "1. sandbox/c11/data belongs to $me, and other users cannot write to it (mode $mode)"
elif [[ "$owner" == "$me" ]]; then
  line fail "1. sandbox/c11/data belongs to $me, but its mode $mode lets every user write to it" \
    "a folder that only the service writes needs no write bit for others (chapter 4.6)"
else
  line fail "1. sandbox/c11/data belongs to $me (it belongs to $owner)" \
    "ls -ld sandbox/c11/data, and who the service runs as"
fi

# 2. the service starts its program
if [[ "$active" == active && -n "$exec_path" && -x "$exec_path" ]]; then
  line ok "2. $unit is active, and the program in its ExecStart exists ($exec_path)"
else
  line fail "2. $unit is active, and the program in its ExecStart exists (now: ${active:-unknown})" \
    "systemctl --user status $unit, then journalctl --user -u $unit -b"
fi

# 3. the port
listeners="$(ss -ltnpH "sport = :$port" 2>/dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u | tr '\n' ' ' || true)"
listeners="${listeners% }"
if [[ "$main_pid" != 0 && "$listeners" == "$main_pid" && -z "$old_pids" ]]; then
  line ok "3. port $port is held by the service's own process (pid $main_pid), and by nothing else"
else
  line fail "3. port $port is held by the service's own process, and by nothing else (now: ${listeners:-nobody})" \
    "ss -ltnp, then ps -o pid,user,lstart,cmd -p <pid> for each pid it shows"
fi

# 4. room on the data disk
if mountpoint -q "$data" 2>/dev/null; then
  use="$(df -P "$data" | awk 'NR == 2 { sub("%", "", $5); print $5 }')"
  size_kb="$(df -P "$data" | awk 'NR == 2 { print $2 }')"
  [[ "$size_kb" =~ ^[0-9]+$ ]] || size_kb=0
  if [[ "$use" =~ ^[0-9]+$ ]] && (( use < 90 )) && [[ ! -e "$data/.lnx-c11-cache" ]] && (( size_kb <= 16384 )); then
    line ok "4. the data disk has room ($use% used), and is still the 16 MB disk the friend made"
  elif (( size_kb > 16384 )); then
    line fail "4. the data disk is still the 16 MB disk the friend made (it is now bigger)" \
      "a bigger disk hides the cause; find what filled it (chapter 11.2)"
  else
    line fail "4. the data disk has room (now ${use:-?}% used)" \
      "df -h, then du -ah on the folder, sorted with sort -h"
  fi
else
  line fail "4. the data disk is mounted on sandbox/c11/data (it is not)" \
    "findmnt sandbox/c11/data; if the machine restarted, run undo.sh and break.sh again"
fi

# 5. the settings the service really has
env_port=""
env_host=""
env_data=""
if [[ "$main_pid" != 0 && -r "/proc/$main_pid/environ" ]]; then
  env_port="$(tr '\0' '\n' <"/proc/$main_pid/environ" | sed -n 's/^PORT=//p' | head -n 1 || true)"
  env_host="$(tr '\0' '\n' <"/proc/$main_pid/environ" | sed -n 's/^HOST=//p' | head -n 1 || true)"
  env_data="$(tr '\0' '\n' <"/proc/$main_pid/environ" | sed -n 's/^DATA_DIR=//p' | head -n 1 || true)"
fi
if [[ -n "$env_data" && "$env_data" != /* ]]; then
  env_data="${workdir:-$HOME}/$env_data"
fi
if [[ -n "$env_data" ]] && [[ "$(realpath -m "$env_data")" == "$(realpath -m "$data")" ]] \
  && [[ "$env_port" == "$port" && -n "$env_host" ]]; then
  line ok "5. the service has PORT, HOST and DATA_DIR, and DATA_DIR is sandbox/c11/data"
else
  line fail "5. the service has PORT=$port, HOST and DATA_DIR=sandbox/c11/data (now: PORT=${env_port:-unset} HOST=${env_host:-unset} DATA_DIR=${env_data:-unset})" \
    "the settings a running process really has are in /proc/<pid>/environ (chapter 2.3)"
fi

# 6. the name
addr="$(getent hosts "$name" 2>/dev/null | awk '{ print $1; exit }' || true)"
local_addr=0
case "$addr" in
  127.* | ::1) local_addr=1 ;;
  "") ;;
  *) for a in $(hostname -I 2>/dev/null); do [[ "$a" == "$addr" ]] && local_addr=1; done ;;
esac
health="$(curl -fsS --max-time 3 "http://$name:$port/health" 2>/dev/null || true)"
if (( local_addr == 1 )) && [[ "$health" == ok ]]; then
  line ok "6. $name points at this machine ($addr) and answers /health"
else
  line fail "6. $name points at this machine and answers /health (now: ${addr:-no address})" \
    "getent hosts $name, then curl -v http://$name:$port/health"
fi

faults_fixed=$section_ok

# end to end, with one test note
stamp="check.sh note $(date +%s)"
reply="$(curl -fsS --max-time 3 -X POST --data "$stamp" "http://127.0.0.1:$port/note" 2>/dev/null || true)"
version="$(curl -fsS --max-time 3 "http://127.0.0.1:$port/" 2>/dev/null | sed -n 's/.*"version":"\([^"]*\)".*/\1/p' || true)"
if [[ "$reply" == saved ]] && grep -qF "$stamp" "$data/notes.log" 2>/dev/null && [[ "$version" == 1.0.0 ]]; then
  line ok "end to end: a note posted to port $port landed in sandbox/c11/data/notes.log, and GET / says 1.0.0"
else
  line fail "end to end: a note posted to port $port lands in sandbox/c11/data/notes.log, and GET / says 1.0.0" \
    "curl -v -X POST --data test http://127.0.0.1:$port/note, then the journal of the service"
fi
printf 'faults fixed: %s of 6\n' "$faults_fixed"

# ---------------------------------------------------------------- the runbook
section "The runbook (capstone/RUNBOOK.md)"
if [[ ! -f "$runbook" ]]; then
  line fail "capstone/RUNBOOK.md exists" "cp capstone/RUNBOOK.template.md capstone/RUNBOOK.md"
else
  report="$(awk '
    function trim(s) { sub(/^[ \t]+/, "", s); sub(/[ \t]+$/, "", s); return s }
    function placeholder(s) { s = trim(s); return (s == "" || s ~ /^<.*>$/ || s ~ /^\$ <.*>$/) }
    function which(l) {
      if (l ~ /^\$ uptime/) return "uptime"
      if (l ~ /^\$ df/) return "df"
      if (l ~ /^\$ free/) return "free"
      if (l ~ /^\$ systemctl/ && l ~ /--failed/) return "failed"
      if (l ~ /^\$ journalctl/) return "journal"
      if (l ~ /^\$ ss/) return "ss"
      if (l ~ /^\$ ps/) return "ps"
      if (l ~ /^\$ top/) return "top"
      if (l ~ /^\$ getent/) return "getent"
      if (l ~ /^\$ curl/) return "curl"
      return ""
    }
    function flush(   miss) {
      if (!inentry) return
      miss = ""
      if (!f["Symptom"]) miss = miss ", symptom"
      if (!(ecmd && eout)) miss = miss ", evidence with a command and its output"
      if (!f["Cause"]) miss = miss ", cause"
      if (!f["Fix"]) miss = miss ", fix"
      if (!f["Prevention"]) miss = miss ", prevention"
      sub(/^, /, "", miss)
      printf "entry\t%s\t%s\n", title, (miss == "" ? "-" : miss)
      inentry = 0
    }
    BEGIN { section = ""; code = 0; inentry = 0; cur = "" }
    /^```/ { code = !code; lastcmd = ""; next }
    code {
      evid = (section == "baseline") || (inentry && cur == "Evidence")
      if (!evid) next
      l = $0
      if (l ~ /root[ \t]+root/) fp[1] = 1
      if (l ~ /203\/EXEC/ || l ~ /locate executable/) fp[2] = 1
      if (l ~ /:3110[ \t]/ && l ~ /pid=[0-9]/) fp[3] = 1
      if (l ~ /100%/) fp[4] = 1
      if (l ~ /c11\/sandbox\/data/ || l ~ /DATA_DIR/) fp[5] = 1
      if (l ~ /192\.0\.2\.10/) fp[6] = 1
      if (section == "baseline") {
        if (l ~ /^\$ /) lastcmd = which(l)
        else if (!placeholder(l) && lastcmd != "") base[lastcmd] = 1
      }
      if (inentry && cur == "Evidence") {
        if (l ~ /^\$ / && !placeholder(l)) ecmd = 1
        else if (!placeholder(l) && ecmd) eout = 1
      }
      next
    }
    /^## / {
      flush()
      if ($0 ~ /^## Baseline/) section = "baseline"
      else if ($0 ~ /^## Entries/) section = "entries"
      else section = "other"
      next
    }
    /^### / {
      if (section == "entries") {
        flush(); inentry = 1; title = trim(substr($0, 5)); split("", f); ecmd = 0; eout = 0; cur = ""
      }
      next
    }
    inentry {
      if (match($0, /^\*\*(Symptom|Evidence|Cause|Fix|Prevention):\*\*/)) {
        cur = substr($0, 3, RLENGTH - 5)
        rest = substr($0, RLENGTH + 1)
        if (!placeholder(rest)) f[cur] = 1
      } else if (cur != "" && !placeholder($0)) {
        f[cur] = 1
      }
    }
    END {
      flush()
      n = 0
      for (k in base) n++
      print "baseline\t" n
      for (k = 1; k <= 6; k++) if (fp[k]) print "fp\t" k
    }
  ' "$runbook")"

  base_n="$(printf '%s\n' "$report" | awk -F '\t' '$1 == "baseline" { print $2 }')"
  if (( ${base_n:-0} >= 8 )); then
    line ok "a baseline: $base_n of the first ten commands, with their output, before any change"
  else
    line fail "a baseline: at least 8 of the first ten commands, with their output (now ${base_n:-0})" \
      "## Baseline in RUNBOOK.md: each command on a line starting with \$, its output below it"
  fi

  entries="$(printf '%s\n' "$report" | awk -F '\t' '$1 == "entry"' | wc -l | tr -d ' ')"
  complete="$(printf '%s\n' "$report" | awk -F '\t' '$1 == "entry" && $3 == "-"' | wc -l | tr -d ' ')"
  if (( complete >= 6 )); then
    line ok "$complete complete entries: symptom, evidence with a command and its output, cause, fix, prevention"
  else
    line fail "6 complete entries (now $complete of $entries)" \
      "each entry under ## Entries starts with ### and has all five fields"
    printf '%s\n' "$report" | awk -F '\t' '$1 == "entry" && $3 != "-" { printf "        %s: missing %s\n", $2, $3 }'
  fi

  fps="$(printf '%s\n' "$report" | awk -F '\t' '$1 == "fp" { print $2 }' | tr '\n' ' ')"
  fp_n="$(printf '%s\n' "$report" | awk -F '\t' '$1 == "fp"' | wc -l | tr -d ' ')"
  if (( fp_n >= 6 )); then
    line ok "evidence from the broken state: 6 of 6 faults"
  else
    missing=""
    for k in 1 2 3 4 5 6; do
      case " $fps " in *" $k "*) ;; *) missing="$missing $k" ;; esac
    done
    line fail "evidence from the broken state: $fp_n of 6 faults (none yet for fault${missing})" \
      "paste the output you saw before the fix, not after it; a mentor reads which lines prove the cause"
  fi
fi

# ---------------------------------------------------------------- hardening
if (( want_harden == 1 )); then
  section "Hardening and handover (chapter 17.4)"

  # H1 who it runs as
  if [[ "$main_pid" != 0 ]] && [[ "$(stat -c %U "/proc/$main_pid" 2>/dev/null || true)" == "$me" ]]; then
    line ok "the service runs as $me through your user manager, never as root"
  else
    line fail "the service runs as $me, never as root" "systemctl --user status $unit shows the main PID; ps -o user= -p <pid>"
  fi

  # H2 limits
  mem_max="$(systemctl --user show -p MemoryMax --value "$unit" 2>/dev/null || true)"
  restart="$(systemctl --user show -p Restart --value "$unit" 2>/dev/null || true)"
  nnp="$(systemctl --user show -p NoNewPrivileges --value "$unit" 2>/dev/null || true)"
  # With swap on, MemoryMax alone pushes the extra memory out to swap and kills nothing,
  # so the unit must also say MemorySwapMax=0 (chapter 17.4, part 1).
  swap_on=0
  if [[ -n "$(swapon --noheadings --show 2>/dev/null || true)" ]]; then
    swap_on=1
  fi
  swap_max="$(systemctl --user show -p MemorySwapMax --value "$unit" 2>/dev/null || true)"
  swap_ok=1
  if (( swap_on == 1 )) && [[ "$swap_max" != 0 ]]; then
    swap_ok=0
  fi
  if [[ "$mem_max" =~ ^[0-9]+$ ]] && [[ "$restart" == on-failure || "$restart" == always || "$restart" == on-abnormal ]] && [[ "$nnp" == yes ]] && (( swap_ok == 1 )); then
    line ok "limits: MemoryMax=$((mem_max / 1048576))M, Restart=$restart, NoNewPrivileges=yes"
  else
    line fail "limits: MemoryMax set, Restart=on-failure, NoNewPrivileges=yes, and MemorySwapMax=0 when this machine has swap (now MemoryMax=${mem_max:-?} Restart=${restart:-?} NoNewPrivileges=${nnp:-?} MemorySwapMax=${swap_max:-?}, swap on=$swap_on)" \
      "add them under [Service], then systemctl --user daemon-reload and restart; swapon --show lists swap"
  fi

  # H3 starts at boot without you
  enabled="$(systemctl --user is-enabled "$unit" 2>/dev/null || true)"
  linger="$(loginctl show-user "$me" -p Linger --value 2>/dev/null || true)"
  if [[ "$enabled" == enabled && "$linger" == yes ]]; then
    line ok "it starts at boot with nobody logged in: enabled, and lingering is on for $me"
  else
    line fail "it starts at boot with nobody logged in (now enabled=${enabled:-?}, linger=${linger:-?})" \
      "systemctl --user enable $unit; sudo loginctl enable-linger $me"
  fi

  # H4 logs to a file, and the file is rotated
  out_line="$(systemctl --user cat "$unit" 2>/dev/null | grep -E '^StandardOutput=(append|file):' | tail -n 1 || true)"
  log_path="${out_line#*:}"
  conf="$here/logrotate.conf"
  rotate_ok=0
  if [[ -n "$out_line" && -f "$conf" ]] && grep -qF "$(dirname "$log_path")" "$conf" \
    && command -v logrotate >/dev/null 2>&1 \
    && logrotate -d -s /dev/null "$conf" >/dev/null 2>&1; then
    if systemctl --user cat "$nightly.service" 2>/dev/null | grep -q logrotate \
      || crontab -l 2>/dev/null | grep -v '^#' | grep -q 'logrotate.*lnx-c11\|lnx-c11.*logrotate\|logrotate.*capstone/logrotate.conf'; then
      rotate_ok=1
    fi
  fi
  if (( rotate_ok == 1 )); then
    line ok "the request log goes to $log_path, and capstone/logrotate.conf rotates it every night"
  else
    line fail "the request log goes to a file under sandbox/c11/logs, capstone/logrotate.conf rotates it, and something runs it every night" \
      "StandardOutput=append:<path> in the unit; logrotate -d -s sandbox/c11/logrotate.state capstone/logrotate.conf"
  fi

  # H5 backups
  scheduled=0
  if [[ "$(systemctl --user is-active "$nightly.timer" 2>/dev/null || true)" == active ]] \
    && systemctl --user cat "$nightly.service" 2>/dev/null | grep -q 'backup.sh'; then
    scheduled=1
  elif crontab -l 2>/dev/null | grep -v '^#' | grep -q 'backup.sh.*sandbox/c11/data'; then
    scheduled=1
  fi
  # shellcheck disable=SC2012
  newest="$(ls -1t "$box"/backups/backup-data-*.tar.gz 2>/dev/null | head -n 1 || true)"
  if (( scheduled == 1 )) && [[ -n "$newest" ]] && tar -tzf "$newest" 2>/dev/null | grep -q 'data/notes.log'; then
    line ok "backups: scheduled every night, and $(basename "$newest") holds data/notes.log"
  else
    line fail "backups: backup.sh from challenge 4 is scheduled, and one archive in sandbox/c11/backups holds data/notes.log" \
      "systemctl --user list-timers; run it once with systemctl --user start $nightly.service"
  fi

  # H6 firewall
  fw_on=0
  fw_rules=0
  if [[ -r /etc/ufw/ufw.conf ]] && grep -q '^ENABLED=yes' /etc/ufw/ufw.conf; then
    fw_on=1
  fi
  if [[ -r /etc/ufw/user.rules ]]; then
    if grep -q -- '--dport 3110 ' /etc/ufw/user.rules && grep -q -- '--dport 22 ' /etc/ufw/user.rules; then
      fw_rules=1
    fi
  elif [[ -f "$handover" ]] && grep -q 'Status: active' "$handover" && grep -q '3110/tcp' "$handover" \
    && grep -q -E '22/tcp|OpenSSH' "$handover"; then
    fw_rules=1
  fi
  if (( fw_on == 1 && fw_rules == 1 )); then
    line ok "firewall: ufw is on, with rules for 3110/tcp and SSH"
  else
    line fail "firewall: ufw is on, with rules for 3110/tcp and SSH (on=$fw_on, rules seen=$fw_rules)" \
      "sudo ufw status verbose; paste it under ## Firewall and SSH in HANDOVER.md if this script cannot read the rules"
  fi

  # H7 key-only SSH
  if [[ ! -f /etc/ssh/sshd_config ]]; then
    line skip "key-only SSH: no SSH server on this machine" "say so under ## Firewall and SSH in HANDOVER.md"
  else
    # sshd keeps the first value it reads for a keyword. Read the files in the order sshd does,
    # up to the first Match block, and print the first value of each keyword.
    first_value() {
      local key word rest inc file v
      key="$(printf '%s' "$1" | tr '[:upper:]' '[:lower:]')"
      while read -r word rest || [[ -n "$word" ]]; do
        [[ -n "$rest" ]] || continue
        word="$(printf '%s' "$word" | tr '[:upper:]' '[:lower:]')"
        case "$word" in
          match)
            echo default
            return 0
            ;;
          include)
            # The paths may hold a glob; sshd reads the matches in lexical order, as the shell sorts them.
            # shellcheck disable=SC2086
            for inc in $rest; do
              [[ "$inc" == /* ]] || inc="/etc/ssh/$inc"
              # shellcheck disable=SC2086
              for file in $inc; do
                [[ -e "$file" ]] || continue
                if [[ ! -r "$file" ]]; then
                  echo "unreadable:$file"
                  return 0
                fi
                v="$(awk -v k="$key" 'tolower($1) == "match" { exit } tolower($1) == k { print tolower($2); exit }' "$file")"
                if [[ -n "$v" ]]; then
                  echo "$v"
                  return 0
                fi
              done
            done
            ;;
          "$key")
            printf '%s\n' "${rest%% *}" | tr '[:upper:]' '[:lower:]'
            return 0
            ;;
        esac
      done </etc/ssh/sshd_config
      echo default
    }
    pw="$(first_value PasswordAuthentication)"
    kbd="$(first_value KbdInteractiveAuthentication)"
    keys=0
    [[ -s "$HOME/.ssh/authorized_keys" ]] && keys=1
    if [[ "$pw" == no && "$kbd" == no && $keys == 1 ]]; then
      line ok "key-only SSH: PasswordAuthentication no, KbdInteractiveAuthentication no, and you have a key in authorized_keys"
    elif [[ "$pw" == unreadable:* || "$kbd" == unreadable:* ]] && [[ -f "$handover" ]] \
      && grep -qi 'passwordauthentication no' "$handover" && (( keys == 1 )); then
      line ok "key-only SSH: sshd -T in HANDOVER.md says passwordauthentication no (this script cannot read ${pw#unreadable:})"
    else
      line fail "key-only SSH (now PasswordAuthentication=$pw, KbdInteractiveAuthentication=$kbd, key in authorized_keys=$keys)" \
        "test key login first, then the drop-in file of chapter 17.4; sudo sshd -T | grep -i authentication"
    fi
  fi

  # H8 the handover README
  if [[ -f "$handover" ]]; then
    missing=""
    for h in "## What runs here" "## Start, stop and check" "## Logs" "## Backups and restore" "## Firewall and SSH" "## When it breaks"; do
      grep -qF "$h" "$handover" || missing="$missing; $h"
    done
    for w in "systemctl --user" "journalctl --user" "tar -xzf" "$port"; do
      grep -qF -- "$w" "$handover" || missing="$missing; the words $w"
    done
    if [[ -z "$missing" ]]; then
      line ok "HANDOVER.md has its six sections, the port, and the commands a stranger needs"
    else
      line fail "HANDOVER.md has its six sections and the commands a stranger needs" "missing${missing#;}"
    fi
  else
    line fail "capstone/HANDOVER.md exists" "chapter 17.4, part 7"
  fi
  printf 'hardening lines passed: %s of %s\n' "$section_ok" "$section_total"
fi

# ---------------------------------------------------------------- defence
if (( want_defence == 1 )); then
  section "Defence (chapter 17.5)"
  defence="$here/DEFENCE.md"
  probes="$here/PROBES.md"
  if [[ -f "$defence" ]]; then
    missing=""
    for h in "## The box I inherited" "## How I found the faults" "## Six faults, six small fixes" "## How I made it hard to break" "## What I would check first next time"; do
      grep -qF "$h" "$defence" || missing="$missing; $h"
    done
    words="$(grep -v '^#' "$defence" | grep -v '^<.*>$' | wc -w | tr -d ' ')"
    if [[ -z "$missing" ]] && (( words >= 300 && words <= 800 )); then
      line ok "DEFENCE.md has its five sections and $words words (about $(( (words + 75) / 150 )) minutes at 150 words a minute)"
    else
      line fail "DEFENCE.md has its five sections and 300 to 800 words (now $words words${missing:+, missing${missing#;}})" \
        "the headings must match chapter 17.5 exactly"
    fi
    numbers() { grep -oE '[0-9]+([.][0-9]+)*%?' | awk 'length($0) >= 2 && $0 != "3110" && $0 != "11"' | sort -u; }
    if [[ -f "$runbook" ]]; then
      rb_numbers="$(awk '/^```/ { code = !code; next } code' "$runbook" | numbers)"
      df_numbers="$(grep -v '^#' "$defence" | numbers)"
      shared="$(comm -12 <(printf '%s\n' "$rb_numbers") <(printf '%s\n' "$df_numbers") | grep -c . || true)"
    else
      shared=0
    fi
    if (( shared >= 4 )); then
      line ok "DEFENCE.md quotes $shared numbers that are also in the evidence of your runbook"
    else
      line fail "DEFENCE.md quotes at least 4 numbers from the evidence in your runbook (now $shared)" \
        "use your own numbers: the use percent, the PIDs, the exit status, the address, the time it took"
    fi
  else
    line fail "capstone/DEFENCE.md exists" "chapter 17.5"
  fi
  if [[ -f "$probes" ]]; then
    report="$(awk '
      /^## / { if (name != "") print name "\t" n; name = substr($0, 4); n = 0; next }
      name != "" && !/^<.*>$/ { n += NF }
      END { if (name != "") print name "\t" n }
    ' "$probes")"
    good=0
    for h in "Probe 1" "Probe 2" "Probe 3" "Troubleshooting"; do
      n="$(printf '%s\n' "$report" | awk -F '\t' -v h="$h" '$1 == h { print $2 }')"
      if [[ "${n:-0}" =~ ^[0-9]+$ ]] && (( ${n:-0} >= 60 && ${n:-0} <= 200 )); then
        good=$((good + 1))
      else
        printf '        %s: %s words (60 to 200)\n' "$h" "${n:-missing}"
      fi
    done
    if (( good == 4 )); then
      line ok "PROBES.md answers three probes and the troubleshooting question, 60 to 200 words each"
    else
      line fail "PROBES.md answers three probes and the troubleshooting question, 60 to 200 words each ($good of 4)" \
        "headings ## Probe 1, ## Probe 2, ## Probe 3 and ## Troubleshooting"
    fi
  else
    line fail "capstone/PROBES.md exists" "chapter 17.5"
  fi
fi

printf '\n%s of %s lines pass. A mentor scores the rubric in capstone/rubric.md.\n' "$ok_count" "$((ok_count + fail_count))"
(( fail_count == 0 ))
