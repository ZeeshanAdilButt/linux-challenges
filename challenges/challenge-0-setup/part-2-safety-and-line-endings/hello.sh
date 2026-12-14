#!/bin/bash
# Prints a greeting and saves it in the sandbox.
set -euo pipefail
root="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
mkdir -p "$root/sandbox/c0"
echo "hello from $(whoami) on $(uname -s)" | tee "$root/sandbox/c0/hello.txt"
