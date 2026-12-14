#!/usr/bin/env bash
# prove.sh, challenge 23 part 2: run commands inside the running box's namespaces with nsenter,
# compare its namespace links with your own, and save the proof in sandbox/c23/p2/proof.txt.
# It only reads. Run it as yourself after part 1; it asks for sudo, because the box is root's.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(git -C "$here" rev-parse --show-toplevel)"
box="$root/sandbox/c23"
out="$box/p2"
mkdir -p "$out"

pid="$(cat "$box/box.pid" 2>/dev/null || true)"
if [[ -z "$pid" ]] || ! pgrep -f '^lnx-c23-box-init' | grep -qx "$pid"; then
  echo "prove.sh: no box is running. Run part 1's start-box.sh first." >&2
  exit 2
fi
echo "sudo: nsenter and reading the links of a root process need root."
sudo -v

# What the box sees, from inside its PID and mount namespaces, and what you see.
# TODO: run ps -e inside the box's PID and mount namespaces, with sudo nsenter -t "$pid" and two flags
ps -e > "$out/inside-ps.txt"
ps -e > "$out/host-ps.txt"

{
  # TODO: ask the box for its hostname, through its UTS namespace
  echo "box_hostname=$(hostname)"
  echo "host_hostname=$(hostname)"
  echo "box_procs=$(tail -n +2 "$out/inside-ps.txt" | wc -l | tr -d ' ')"
  echo "host_procs=$(tail -n +2 "$out/host-ps.txt" | wc -l | tr -d ' ')"
  echo "pid1_inside=$(awk 'NR > 1 && $1 == 1 {print $4}' "$out/inside-ps.txt")"
  for t in pid uts mnt net; do
    if [[ "$(sudo readlink "/proc/$pid/ns/$t")" == "$(readlink "/proc/self/ns/$t")" ]]; then
      echo "same_$t=yes"
    else
      echo "same_$t=no"
    fi
  done
  echo "lsns_uts=$(sudo lsns -t uts -n -o NS,PID,COMMAND | grep lnx-c23-box-init | tr -s ' ' | sed 's/^ //')"
} | tee "$out/proof.txt"
echo "saved: sandbox/c23/p2/proof.txt"
