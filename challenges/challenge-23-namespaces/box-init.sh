#!/usr/bin/env bash
# box-init.sh HOST_UTS, challenge 23: the first program of the test box. Do not edit it.
# start-box.sh runs it as root in new namespaces. It refuses to set the hostname unless it has
# a UTS namespace of its own, so a missing flag can never rename your machine. Then it waits.
set -euo pipefail
host_uts="${1:?usage: box-init.sh HOST_UTS}"
if [[ "$(readlink /proc/self/ns/uts)" == "$host_uts" ]]; then
  echo "box-init.sh: refusing to set the hostname, because the box shares your machine's UTS namespace ($host_uts). Add --uts to the flags." >&2
  exit 3
fi
hostname lnx-c23-box
exec -a lnx-c23-box-init sleep infinity
