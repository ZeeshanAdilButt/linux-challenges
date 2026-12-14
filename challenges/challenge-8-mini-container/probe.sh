#!/bin/sh
# probe.sh: prints what a process can see, one key=value per line.
# mini-container.sh runs it twice: inside the box (saved as box.txt) and outside, as you
# (saved as host.txt). The tests compare the two files. You do not need to change this file.
# It is plain sh, so it runs in Ubuntu's sh (dash) and in Alpine's sh (BusyBox) alike.
echo "hostname=$(hostname)"
echo "pid=$$"
for ns in pid uts mnt net; do
  echo "${ns}_ns=$(readlink /proc/self/ns/$ns)"
done
# Count the processes this /proc shows, without starting one more to do it.
set -- /proc/[0-9]*
echo "procs=$#"
if [ -r /etc/os-release ]; then
  os=$(. /etc/os-release && echo "$ID $VERSION_ID")
  echo "os=$os"
fi
echo "cgroup=$(cat /proc/self/cgroup)"
if [ -r /sys/fs/cgroup/memory.max ]; then
  echo "memory_max=$(cat /sys/fs/cgroup/memory.max)"
else
  echo "memory_max=none"
fi
# Only inside a box with a new root: is anything of the old root still reachable?
if [ -d /old-root ]; then
  set -- /old-root/*
  if [ -e "$1" ]; then echo "old_root_entries=$#"; else echo "old_root_entries=0"; fi
fi
echo "ifaces=$(awk -F: 'NR > 2 { gsub(/ /, "", $1); printf "%s ", $1 }' /proc/net/dev)"
echo "addrs=$(ip -4 addr show 2>&1 | awk '$1 == "inet" { printf "%s ", $2 }')"
echo "ping_host=$(ping -c 3 -W 1 10.88.0.1 2>&1 | grep 'packets transmitted')"
