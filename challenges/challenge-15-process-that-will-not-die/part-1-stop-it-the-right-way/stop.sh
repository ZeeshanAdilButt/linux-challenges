#!/usr/bin/env bash
# Challenge 15: stop the process that holds a port the right way, even when it ignores SIGTERM
# and a parent starts it again. Never stop anything by its name.
# Usage: bash stop.sh PORT
set -euo pipefail
port="${1:?usage: bash stop.sh PORT}"

# TODO 1: find the PID that listens on PORT (lsof -t -iTCP:PORT -sTCP:LISTEN, or ss on Linux).
#         Print "nothing listens on port PORT" and exit 1 if there is none.
pid=""

# TODO 2: find its parent's PID with ps -o ppid= -p PID, and show both with
#         ps -o pid,ppid,stat,command -p PID,PARENT

# TODO 3: stop the parent first, with SIGTERM, and wait until it has ended (kill -0 PARENT).

# TODO 4: ask the worker with SIGTERM, wait up to 3 seconds, and only then send SIGKILL.
#         Print each signal you send and the PID you send it to.

# TODO 5: check that nothing listens on PORT any more, then exit 0.
exit 1
