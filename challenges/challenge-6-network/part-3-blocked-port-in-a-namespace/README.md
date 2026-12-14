# Challenge 6, part 3: a blocked port in a namespace

The hardest network failure to read is the one that says nothing. The server runs, the address is right, the port is right, and the request just waits until it gives up. Somewhere in between, a firewall drops the packets without a word. On a real server you would meet this through SSH on a machine you cannot see. Here you build a small second machine inside your own Linux, put a firewall rule in front of it, and find the rule from evidence.

## The idea

A **network namespace** is a separate copy of the network inside one Linux kernel: its own interfaces, its own addresses, its own ports and its own firewall rules. Programs inside it see only that copy. Module 15 uses one to build a container. Here it stands in for a second machine.

A **veth pair** is a virtual cable with two ends: a packet sent into one end comes out of the other. One end stays on your machine with the address `10.66.0.1`. The other end goes into the namespace `lnx-c6-ns` with `10.66.0.2`. daftar-api runs inside and listens on `0.0.0.0:3006`. Then `firewall.sh`, copied from a teammate's notes, adds the namespace's rules with `iptables`, the classic tool for the kernel's packet filter.

The method is the one from chapter 10.5. A **refusal** comes back at once: something answered and said no port is open there. A **timeout** means nothing answered at all. When `ping` answers and `ss` shows the server listening, but the port times out, the packets are dropped on the way: read the firewall.

## What this part changes, and the undo

This part needs Linux and `sudo`, because only root may make namespaces and firewall rules. Run `setup-ns.sh` as yourself, without `sudo` in front: it asks `sudo` for each step and prints the command first. Every change lives inside the namespace or on the cable, never in your own machine's firewall. `firewall.sh` checks with `ip netns identify` that it runs inside `lnx-c6-ns` and refuses to run anywhere else.

| Change | Command | Undo |
|---|---|---|
| a namespace `lnx-c6-ns` | `sudo ip netns add lnx-c6-ns` | `sudo ip netns delete lnx-c6-ns` |
| a veth pair, one end moved into the namespace | `sudo ip link add lnx-c6-veth0 type veth peer name lnx-c6-veth1`, `sudo ip link set lnx-c6-veth1 netns lnx-c6-ns` | deleted with the namespace; else `sudo ip link delete lnx-c6-veth0` |
| `10.66.0.1/24` on your end, `10.66.0.2/24` inside | `sudo ip addr add 10.66.0.1/24 dev lnx-c6-veth0`, `sudo ip netns exec lnx-c6-ns ip addr add 10.66.0.2/24 dev lnx-c6-veth1`, and `ip link set ... up` for both ends and `lo` | deleted with the cable |
| daftar-api inside, running as you | `sudo ip netns exec lnx-c6-ns sudo -u YOU env HOST=0.0.0.0 PORT=3006 node daftar-api/server.mjs &` | `sudo ip netns pids lnx-c6-ns`, then `sudo kill PID` for each |
| the namespace's firewall rules | `sudo ip netns exec lnx-c6-ns bash firewall.sh` | deleted with the namespace |

`undo.sh` does the undo column in the right order: it stops the processes inside by their PIDs first, because a namespace stays alive while a process runs in it, then deletes the namespace. `bash toolkit/cleanup.sh 6` also deletes namespaces named `lnx-c6-*`, but it does not stop the processes inside, so run `undo.sh` first.

## Steps

Run every command from the root of your repository.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-6-network/part-3-blocked-port-in-a-namespace/test.mjs` | `fail 4` on Linux (`skipped 4` on macOS) |
| 2 | Read `setup-ns.sh` and `firewall.sh` | the five changes above |
| 3 | `bash challenges/challenge-6-network/part-3-blocked-port-in-a-namespace/setup-ns.sh` | each step after a `+`, then `daftar-api 1.0.0 listening on 0.0.0.0:3006` and `Ready.` |
| 4 | `ip -br addr show lnx-c6-veth0` | `UP` and `10.66.0.1/24` |
| 5 | `curl -sS --connect-timeout 3 http://10.66.0.2:3006/health` | after 3 seconds: `curl: (28) ... Timeout was reached` |
| 6 | `ping -c 2 10.66.0.2` | two replies: the namespace is there |
| 7 | `sudo ip netns exec lnx-c6-ns ss -ltnp` | `0.0.0.0:3006` and `node`: the server listens |
| 8 | `sudo ip netns exec lnx-c6-ns iptables -L INPUT -n -v --line-numbers` | a short list of rules, each with a `pkts` counter; one of them has a counter that is not 0 |
| 9 | Run step 5, then step 8 again | the counter on that `DROP` line went up: your packets |
| 10 | Delete the rule that eats your packets: `sudo ip netns exec lnx-c6-ns iptables -D INPUT N`, with its number N from the `num` column | nothing |
| 11 | Run step 5 again | `ok`, at once |
| 12 | Remove the same rule from `firewall.sh`, so it does not come back with the next setup | |
| 13 | `node --test challenges/challenge-6-network/part-3-blocked-port-in-a-namespace/test.mjs` | `pass 4` |
| 14 | `bash challenges/challenge-6-network/part-3-blocked-port-in-a-namespace/undo.sh` | `challenge 6, part 3: undone` |

Rules are read from the top, and the first rule that matches a packet decides.

<details><summary>Hint</summary>

The rule with the rising counter is a `DROP` with `dpts:3000:3010`. It matches every TCP packet to ports 3000 to 3010, and 3006 is one of them. In this list it is rule 4, so step 10 is `iptables -D INPUT 4`, and step 12 removes the `DROP` line from `firewall.sh`.

</details>

To see the other answer, change that rule from `DROP` to `REJECT` in step 10 with `iptables -R INPUT 4 -p tcp --dport 3000:3010 -j REJECT`: curl then fails at once with `Couldn't connect to server`, exit 7, because the firewall answers. Then delete the rule.

`iptables -V` prints `(nf_tables)` when your `iptables` writes its rules into nftables, the newer framework in the kernel. Then `sudo ip netns exec lnx-c6-ns nft list ruleset` shows the same rules in nft's own words. You do not need `nft` for this part.

## What the test checks

The test never calls `sudo`. It checks that the namespace exists (`ip netns list`), that `lnx-c6-veth0` has `10.66.0.1/24`, that `GET http://10.66.0.2:3006/health` answers 200 within 3 seconds, and that `firewall.sh` has no `DROP` or `REJECT` rule that covers port 3006 and still has its guard. A timeout and a refusal get different failure messages, each naming the next command to run.

## Where each number comes from

| Fact | From |
|---|---|
| `c6.p3.first_result_name` | what the test's request met: `timeout`, `refused` or `answered` |
| `c6.p3.status_code` | the status of `/health` inside the namespace: 200 |
| `c6.p3.answer_ms` | how long that request took, in milliseconds |

## Runs on

WSL2 and a Linux virtual machine, with `sudo`. A Codespace may not allow network namespaces (not tested yet). Not macOS: it has no network namespaces and no `iptables`, so the test skips every check; read `results.md`. If `setup-ns.sh` says `iptables is missing`, install it with `sudo apt install iptables`.
