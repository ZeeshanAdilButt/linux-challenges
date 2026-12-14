#!/usr/bin/env bash
# big-order.sh, challenge 22: send the oven a big order. It starts to hold more and more memory.
set -euo pipefail
systemctl --user kill --kill-whom=main --signal=SIGUSR2 lnx-c22-oven.service
echo "big order sent: the oven starts to grow"
