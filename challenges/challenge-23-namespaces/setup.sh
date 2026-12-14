#!/usr/bin/env bash
# setup.sh, challenge 23: check that this machine can run the challenge, and save what your
# own shell's namespaces are in sandbox/c23/setup.txt. It changes nothing else and needs no sudo.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(git -C "$here" rev-parse --show-toplevel)"
box="$root/sandbox/c23"
fail() { echo "FAIL: $*" >&2; exit 1; }

[[ "$(uname -s)" == Linux ]] || fail "this challenge needs Linux: WSL2 or a Linux virtual machine (chapter 2.2). macOS has no namespaces."
for tool in unshare nsenter lsns ip ping sudo; do
  command -v "$tool" >/dev/null || fail "$tool is missing. On Ubuntu: util-linux has unshare, nsenter and lsns; iproute2 has ip; iputils-ping has ping."
done
echo "ok: unshare, nsenter, lsns, ip, ping and sudo"
if pgrep -f '^lnx-c23-box-init' >/dev/null; then
  echo "note: a box from an earlier run is still running (PID $(pgrep -f '^lnx-c23-box-init' | head -1)). Stop it with: bash challenges/challenge-23-namespaces/undo.sh"
else
  echo "ok: no box left from an earlier run"
fi
if ip netns list 2>/dev/null | grep -qw lnx-c23-ns; then
  echo "note: the network namespace lnx-c23-ns is left from an earlier run. undo.sh removes it."
fi
mkdir -p "$box"
{
  echo "hostname=$(hostname)"
  for t in pid uts mnt net; do echo "${t}_ns=$(readlink /proc/self/ns/$t)"; done
} | tee "$box/setup.txt"
echo "saved: sandbox/c23/setup.txt"
