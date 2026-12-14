# Challenge 23, part 3: a network of its own

Part 2 proved that the box still shares your network: its programs see your interfaces and your ports. In this part `net.sh` makes a network namespace, `lnx-c23-ns`, joins it to your machine with a virtual cable, gives each end an address and pings across. These are missions 4 and 5 of the desktop lab "Namespaces: a process in its own world".

## The idea

A new network namespace has only `lo`, switched off, and no way out. `ip netns add` makes a named one that stays after its last process ends, and `ip -n NAME` runs an `ip` command inside it. A **veth pair** is two interfaces joined like the ends of one cable: you make both on your machine, then move one into the namespace. Each end needs an address in the same network, here `10.123.0.0/24`, and must be switched on; a veth end shows UP only when its peer is up too (chapter 15.4).

The starter makes the namespace and switches on `lo`, but lays no cable, the planted fault. Its next line then fails with `Cannot find device "lnx-c23-host"`.

## Why sudo, and how to undo it

Namespaces and links change your machine's network, so every `ip` change uses `sudo`, and the script says why first. The names start with `lnx-c23-` and the addresses are in a private range nothing else here uses. `bash challenges/challenge-23-namespaces/undo.sh` deletes the namespace, which deletes the inside end and so the whole pair, and the box from part 1.

## Steps

| # | Do this | You should see |
|---|---|---|
| 1 | `cd challenges/challenge-23-namespaces/part-3-a-network-of-its-own && ./net.sh` | the starter: `Cannot find device "lnx-c23-host"` |
| 2 | `sudo ip -n lnx-c23-ns link` | only `lo` |
| 3 | Fill in the TODO in `net.sh` | |
| 4 | `./net.sh` | `ifaces_inside=lnx-c23-box lo`, both addresses, and `ping=3 packets transmitted, 3 received, 0% packet loss, ...` |
| 5 | `ip -br link show lnx-c23-host` | `lnx-c23-host@if...` with the state UP |
| 6 | `cd - && node --test challenges/challenge-23-namespaces/part-3-a-network-of-its-own/test.mjs` | `pass 2` |
| 7 | `bash challenges/challenge-23-namespaces/undo.sh && bash toolkit/cleanup.sh 23` | the box stopped, the namespace and the link removed, `challenge 23: clean` |

## What the test checks

| Test | Passes when |
|---|---|
| net.sh makes a veth pair and moves one end into lnx-c23-ns | no TODO, `ns=lnx-c23-ns`, `ip link add "$host_if" type veth peer name "$box_if"`, `ip link set "$box_if" netns "$ns"`, and both addresses |
| lnx-c23-ns has lo and lnx-c23-box, both ends have their address, and the ping crosses | `net.txt` says `ifaces_inside=lnx-c23-box lo`, `addr_inside=10.123.0.2/24`, `addr_host=10.123.0.1/24`, and the ping line has 1 or more received |

The second test needs Linux. It saves `c23.p3.received_count`.

## Runs on

WSL2 and a Linux virtual machine, with `sudo`, iproute2 and iputils-ping. macOS: the first test runs, the second skips.
