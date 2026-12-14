#!/usr/bin/env bash
# fetch-rootfs.sh, challenge 8 part 2: download the Alpine 3.24.4 mini root filesystem,
# check it against its .sha256 file, and unpack it into sandbox/c8/rootfs.
# Run it as yourself. It needs no sudo, and it refuses to unpack a file it could not check.
#
#   ./fetch-rootfs.sh
#
# Two settings exist for the tests, and you do not need them:
#   LNX_C8_MIRROR  where to download from (default: Alpine's own download server)
#   LNX_C8_DIR     where to put download/ and rootfs/ (default: sandbox/c8; must be inside it)
set -euo pipefail

version=3.24.4
mirror="${LNX_C8_MIRROR:-https://dl-cdn.alpinelinux.org/alpine/v3.24/releases}"

fail() { echo "fetch-rootfs.sh: $*" >&2; exit 1; }

case "$(uname -m)" in
  x86_64) arch=x86_64 ;;
  aarch64 | arm64) arch=aarch64 ;;
  *) fail "this challenge has no Alpine root for a $(uname -m) machine; use the recorded run in chapter 15.5" ;;
esac
file="alpine-minirootfs-$version-$arch.tar.gz"

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$(git -C "$here" rev-parse --show-toplevel)" && pwd -P)"
mkdir -p "${LNX_C8_DIR:-$root/sandbox/c8}"
dir="$(cd "${LNX_C8_DIR:-$root/sandbox/c8}" && pwd -P)"
case "$dir/" in
  "$root/sandbox/c8/"*) ;;
  *) fail "refusing to write to $dir: it is outside $root/sandbox/c8" ;;
esac
dl="$dir/download"
rootfs="$dir/rootfs"
mkdir -p "$dl"

# Download once. On a weak connection, a second run reuses the file you already have.
if [[ -s "$dl/$file" ]]; then
  echo "already downloaded: $file ($(wc -c < "$dl/$file" | tr -d ' ') bytes)"
else
  echo "downloading $file"
  curl -fL --retry 3 -o "$dl/$file" "$mirror/$arch/$file" || fail "could not download $mirror/$arch/$file"
fi

# The check.
# TODO: download $file.sha256 from the same place, check $file against it with sha256sum -c,
# and stop with fail if the .sha256 file is missing, names another file, or does not match.
# Until then, this script unpacks whatever it downloaded, which is the fault to fix.

# Unpack it as you, so every file in sandbox/c8 stays yours and cleanup.sh can remove it.
if [[ -f "$rootfs/etc/alpine-release" ]]; then
  echo "already unpacked: Alpine $(cat "$rootfs/etc/alpine-release") in $rootfs"
  exit 0
fi
mkdir -p "$rootfs"
tar -xzf "$dl/$file" -C "$rootfs"
echo "unpacked Alpine $(cat "$rootfs/etc/alpine-release") into $rootfs"
