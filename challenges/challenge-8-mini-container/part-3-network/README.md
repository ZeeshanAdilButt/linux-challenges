# Challenge 8, part 3: network

The box from part 2 has its own root and a memory limit, but it still shares your network. If an app inside it listens on port 3000, it takes port 3000 from your machine, which is the very clash that started module 15. In this part the box gets a network of its own, with one cable to your machine, and a ping crosses it both ways.

## The idea

A **network namespace** has its own network devices, addresses, routes and ports. A new one holds only `lo`, switched off. To reach it, you need a **veth pair**: two virtual network devices joined like the ends of one cable, so a packet sent into one end comes out of the other (veth(4)). The script keeps one end, `lnx-c8-host`, on your machine with the address `10.88.0.1/24`, and moves the other end, `lnx-c8-box`, into the namespace `lnx-c8-ns` with `10.88.0.2/24`.

The commands are the ones from chapter 15.4: `ip netns add`, `ip link add ... type veth peer name ...`, `ip link set ... netns ...`, `ip addr replace`, `ip link set ... up`, and `ip netns exec` to run a command inside the namespace. The box joins the namespace through `nsenter --net=/run/netns/lnx-c8-ns`, which changes the network and nothing else, before `unshare` makes the rest of its namespaces.

```text
your machine                               the box (network namespace lnx-c8-ns)
lnx-c8-host 10.88.0.1/24  <--- veth --->   lnx-c8-box 10.88.0.2/24
```

## Why sudo, and how to undo it

| sudo step | Why it needs root | Undo |
|---|---|---|
| `sudo ip netns add lnx-c8-ns` | a named network namespace is a mount under `/run/netns`, which belongs to root | `sudo ip netns delete lnx-c8-ns`, or `bash toolkit/cleanup.sh 8` |
| `sudo ip link add`, `sudo ip link set`, `sudo ip addr replace` | changing network devices needs root | deleting the namespace destroys the veth devices in it (network_namespaces(7)); if `ip link show lnx-c8-host` still prints the device afterwards, `sudo ip link delete lnx-c8-host` |
| `sudo ip netns exec lnx-c8-ns ip ...` | the same, inside the namespace | as above |
| `sudo sh -c ... nsenter --net=... unshare ...` | joining a namespace and making new ones needs root | nothing: the box's own namespaces end with it |

Every network step checks first, so running the script twice changes nothing that is already there.

## Steps

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-8-mini-container/part-3-network/test.mjs` | `fail 5` on Linux (`fail 1`, `skipped 4` on macOS) |
| 2 | `cd challenges/challenge-8-mini-container/part-3-network` | |
| 3 | `./mini-container.sh` (the starter) | the box's lines with `ifaces=lo` and an empty `ping_host=`, then your machine's ping with `100% packet loss`, and the script stops |
| 4 | Write the veth steps in `net_up` where the TODO is | |
| 5 | `./mini-container.sh` | `ifaces=lo lnx-c8-box`, `addrs=127.0.0.1/8 10.88.0.2/24`, `ping_host=3 packets transmitted, 3 packets received, 0% packet loss`, then your machine's ping with `0% packet loss` |
| 6 | `ip addr show lnx-c8-host` | your end, `inet 10.88.0.1/24`, and `state UP` |
| 7 | `sudo ip netns exec lnx-c8-ns ip addr` | `lo` with `127.0.0.1/8`, and `lnx-c8-box@if...` with `inet 10.88.0.2/24` |
| 8 | `cd ~/linux-challenges && node --test challenges/challenge-8-mini-container/part-3-network/test.mjs` | `pass 5`, `fail 0` |
| 9 | Commit, then `bash toolkit/cleanup.sh 8` | `removing folder ...`, `removing network namespace lnx-c8-ns (sudo)`, `removing cgroup /sys/fs/cgroup/lnx-c8-box (sudo)`, `challenge 8: clean` |

Cleanup also removes `sandbox/c8/download`, so a later run downloads the 3.7 MB tarball again. Commit before you clean up: the tests read the files in `sandbox/c8`, and `facts.json` keeps your numbers.

## What the test checks

| Test | Passes when |
|---|---|
| no TODO left, and the veth pair with the course's names | the script is executable, `bash -n` accepts it, and it holds the `ip link add` and `ip link set ... netns` lines and both addresses |
| a network namespace of its own, with only lo and lnx-c8-box | the `net_ns` links of `box.txt` and `host.txt` differ, and the box sees exactly `lo` and `lnx-c8-box` |
| the box end has 10.88.0.2/24 | `box.txt` lists `10.88.0.2/24` |
| a ping crosses the pair both ways | the box's ping of 10.88.0.1 and your machine's ping of 10.88.0.2 (`host-ping.txt`) each got at least one answer |
| still Alpine, PID 1 and 64 MiB | parts 1 and 2 still hold |

## Where each number comes from

`ifaces` is the list of devices in `/proc/net/dev`, which shows the devices of the reader's network namespace. `addrs` is `ip -4 addr show`, here BusyBox's `ip`. `ping_host` is the summary line of the box's `ping -c 3 -W 1 10.88.0.1`; `host-ping.txt` is your machine's `ping -c 3 10.88.0.2`. The test saves `c8.p3.box_ifaces_count` (2), `c8.p3.box_ping_received_count` (3 in the reference run) and `c8.p3.host_ping_loss_percent` (0).

## Runs on

WSL2 and a Linux virtual machine, with `sudo` and the `ip` command (package `iproute2`, part of Ubuntu). A Codespace is not tested: use the recorded run in chapter 15.5. On macOS the first test runs and the rest skip.
