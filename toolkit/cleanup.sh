#!/usr/bin/env bash
# Remove only what challenge N made. Usage: bash toolkit/cleanup.sh <N>
# It prints each thing before it removes it, asks before anything that needs sudo,
# and never touches a name that does not belong to challenge N:
#   - processes whose PID is in a *.pid file under sandbox/c<N>
#   - swap files, mounts, LVM volume groups (lnx-c<N>-*) and loop devices backed by files under sandbox/c<N>
#   - the folder sandbox/c<N> in this repository
#   - systemd user units, and their drop-in folders, named lnx-c<N>-*
#   - systemd system units named lnx-c<N>-* in /etc/systemd/system
#   - network namespaces, links, nftables tables and cgroups named lnx-c<N>-*
#   - users, groups and folders /srv/lnx-c<N>-* (challenge 2 and others)
#   - files named for the challenge in /etc/sysctl.d, /etc/modprobe.d, /etc/sudoers.d, /usr/local/bin and /opt
# A challenge whose README has its own undo.sh: run that first; it knows the exact changes.
set -euo pipefail
n="${1:-}"
if [[ ! "$n" =~ ^[0-9]+$ ]]; then
  echo "usage: bash toolkit/cleanup.sh <challenge number>" >&2
  exit 2
fi
root="$(cd "$(dirname "$0")/.." && pwd)"
box="$root/sandbox/c$n"
tag="lnx-c$n-"
ask() { read -r -p "$1 [y/N] " answer; [[ "$answer" == y || "$answer" == Y ]]; }
have() { command -v "$1" >/dev/null 2>&1; }

if [[ -d "$box" ]]; then
  # 1. Processes the challenge started and recorded.
  while IFS= read -r pidfile; do
    pid="$(tr -cd '0-9' < "$pidfile")"
    if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
      echo "stopping process $pid (from ${pidfile#"$root"/})"
      kill "$pid" 2>/dev/null || true
    fi
  done < <(find "$box" -name '*.pid' -type f 2>/dev/null)
  if [[ "$(uname -s)" == Linux ]]; then
    # 2. Swap files inside the sandbox.
    if [[ -r /proc/swaps ]]; then
      for sw in $(awk -v b="$box/" 'index($1, b) == 1 {print $1}' /proc/swaps); do
        if ask "turn off swap file $sw (sudo swapoff)?"; then sudo swapoff "$sw"; fi
      done
    fi
    # 3. Mounts under the sandbox, deepest first.
    for mnt in $(awk -v b="$box/" 'index($2, b) == 1 {print $2}' /proc/mounts | sort -r); do
      if ask "unmount $mnt (sudo umount)?"; then sudo umount "$mnt"; fi
    done
    # 4. Volume groups named for the challenge.
    if have vgs; then
      for vg in $(sudo -n vgs --noheadings -o vg_name 2>/dev/null | awk '{print $1}' | grep "^$tag" || true); do
        if ask "deactivate volume group $vg (sudo vgchange -an)?"; then sudo vgchange -an "$vg"; fi
      done
    fi
    # 5. Loop devices whose backing file is in the sandbox.
    if have losetup; then
      for dev in $(losetup -nO NAME,BACK-FILE 2>/dev/null | awk -v b="$box/" 'index($2, b) == 1 {print $1}'); do
        if ask "detach loop device $dev (sudo losetup -d)?"; then sudo losetup -d "$dev"; fi
      done
    fi
  fi
  # 6. The folder itself. A challenge may leave a folder without x or w; give yourself access back first.
  if [[ -n "$(awk -v b="$box/" 'index($2, b) == 1' /proc/mounts 2>/dev/null)" ]]; then
    echo "something is still mounted under $box. Unmount it first (see the challenge's undo.sh)." >&2
    exit 1
  fi
  chmod -R u+rwx -- "$box" 2>/dev/null || true
  if [[ -n "$(find "$box" ! -user "$(id -un)" -print -quit 2>/dev/null)" ]]; then
    echo "some files in $box belong to another user (often root, after sudo). Give them back first:" >&2
    echo "  sudo chown -R \"\$(id -un)\": \"$box\"" >&2
    exit 1
  fi
  echo "removing folder $box"
  rm -rf -- "$box"
fi

# 7. systemd user units and their drop-in folders.
if have systemctl && systemctl --user list-units --all --no-legend "${tag}*" >/dev/null 2>&1; then
  for unit in $(systemctl --user list-units --all --no-legend --plain "${tag}*" | awk '{print $1}'); do
    echo "stopping and disabling user unit $unit"
    systemctl --user disable --now "$unit" || true
  done
  for file in "$HOME/.config/systemd/user/${tag}"*; do
    [[ -e "$file" ]] || continue
    echo "removing $file"
    rm -rf -- "$file"
  done
  systemctl --user daemon-reload || true
fi

# 8. systemd system units.
for file in /etc/systemd/system/"${tag}"*; do
  [[ -e "$file" ]] || continue
  if ask "stop and remove system unit $(basename "$file") (sudo)?"; then
    sudo systemctl disable --now "$(basename "$file")" 2>/dev/null || true
    sudo rm -rf -- "$file"
    sudo systemctl daemon-reload
  fi
done

# 9. Network namespaces, leftover links and nftables tables.
if have ip; then
  for ns in $(ip netns list 2>/dev/null | awk '{print $1}' | grep "^$tag" || true); do
    for pid in $(sudo ip netns pids "$ns" 2>/dev/null || true); do
      echo "stopping process $pid inside $ns (sudo)"
      sudo kill "$pid" || true
    done
    echo "removing network namespace $ns (sudo)"
    sudo ip netns delete "$ns"
  done
  for link in $(ip -o link show 2>/dev/null | awk -F': ' '{print $2}' | cut -d@ -f1 | grep "^$tag" || true); do
    echo "removing leftover link $link (sudo)"
    sudo ip link delete "$link" || true
  done
fi
if have nft; then
  sudo -n nft list tables 2>/dev/null | awk -v t="$tag" 'index($3, t) == 1 {print $2, $3}' | while read -r family name; do
    echo "removing nftables table $family $name (sudo)"
    sudo nft delete table "$family" "$name" || true
  done
fi

# 10. cgroups.
for cg in /sys/fs/cgroup/"${tag}"*; do
  [[ -d "$cg" ]] || continue
  echo "removing cgroup $cg (sudo)"
  sudo rmdir "$cg" || echo "  still in use: stop the processes in $cg/cgroup.procs first"
done

# 11. Users, groups and /srv folders.
if have getent; then
  for u in $(getent passwd | cut -d: -f1 | grep "^$tag" || true); do
    if ask "remove user $u (sudo userdel)?"; then sudo userdel "$u"; fi
  done
  for g in $(getent group | cut -d: -f1 | grep "^$tag" || true); do
    if ask "remove group $g (sudo groupdel)?"; then sudo groupdel "$g"; fi
  done
fi
for d in /srv/"${tag}"*; do
  [[ -d "$d" ]] || continue
  if ask "remove folder $d (sudo rm -r)?"; then sudo rm -r -- "$d"; fi
done

# 12. Files named for the challenge in system folders.
for f in /etc/sysctl.d/*"lnx-c$n"* /etc/modprobe.d/*"lnx-c$n"* /etc/sudoers.d/"${tag}"* /usr/local/bin/"${tag}"* /opt/"${tag}"*; do
  [[ -e "$f" ]] || continue
  if ask "remove $f (sudo rm -r)?"; then sudo rm -r -- "$f"; fi
done
echo "challenge $n: clean"
