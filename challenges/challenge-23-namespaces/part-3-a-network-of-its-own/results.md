# Reference run: challenge 23, part 3

Constructed, not recorded: the author had no Linux machine. The rows follow ip-netns(8), ip-link(8), veth(4) and ping(8) on Ubuntu 24.04 (iproute2 6.1, iputils 20240117), for the made-up user amina on WSL2. Times will differ. To be re-recorded on Ubuntu 24.04.

| Command | Output | Note |
|---|---|---|
| `./net.sh` (starter) | `sudo: making a network namespace and links ...` / `Cannot find device "lnx-c23-host"` | `set -e` stops the script; the namespace exists with `lo` only |
| `sudo ip -n lnx-c23-ns link` | `1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN mode DEFAULT group default qlen 1000` / `    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00` | no cable |
| `./net.sh` (fixed) | `ifaces_inside=lnx-c23-box lo` / `addr_inside=10.123.0.2/24` / `addr_host=10.123.0.1/24` / `ping=3 packets transmitted, 3 received, 0% packet loss, time 2031ms` / `saved: sandbox/c23/p3/net.txt` | |
| `ip -br link show lnx-c23-host` | `lnx-c23-host@if2     UP             6a:1f:0c:2e:91:b4 <BROADCAST,MULTICAST,UP,LOWER_UP>` | `@if2` is the peer's index inside the namespace |
| `node --test challenges/challenge-23-namespaces/part-3-a-network-of-its-own/test.mjs` (repository root) | `✔ net.sh makes a veth pair and moves one end into lnx-c23-ns` / `✔ lnx-c23-ns has lo and lnx-c23-box, both ends have their address, and the ping crosses` / `ℹ pass 2` | fact `c23.p3.received_count` 3 |
| `bash challenges/challenge-23-namespaces/undo.sh` | `stopping the box, PID 7345, and with it its PID namespace (sudo kill)` / `removing the network namespace lnx-c23-ns, with the veth end inside it (sudo)` / `challenge 23: undone` | deleting the namespace deleted both ends of the pair |
