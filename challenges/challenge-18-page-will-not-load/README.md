# Challenge 18: the page that will not load

Chapter 13.2. A lab module challenge: no new idea, only modules 10 to 12 put together. It is the same scenario as the desktop lab "The page that will not load" (`linux-lab-page-will-not-load`), set up on your own Linux.

The shop answers on its own server, and from the office machine the page never loads. Three faults are stacked, one per layer: the name points at a dead address, the server listens on loopback only, and a firewall rule drops the port. Here your own machine is the office desk, and the shop server is a network namespace called `lnx-c18-web`, a second network stack inside your Linux, joined to yours by a virtual cable.

## Safety

| What | Where | Undo |
|---|---|---|
| a network namespace and a veth pair | `lnx-c18-web`, `lnx-c18-veth0` (10.18.0.1) and `lnx-c18-veth1` (10.18.0.2) | `bash challenges/challenge-18-page-will-not-load/undo.sh` |
| firewall rules | inside `lnx-c18-web` only; `firewall.sh` refuses to run anywhere else | deleting the namespace deletes them |
| daftar-api, its log and the evidence files | `sandbox/c18/` | `undo.sh`, then `bash toolkit/cleanup.sh 18` |

`setup.sh` uses `sudo` for each step and prints the step first, because only root may make a namespace, a veth pair and firewall rules. Your own firewall and `/etc/hosts` are never touched: the office desk's hosts lines live in `part-1-the-name/hosts`, and `ask.sh` hands them to curl with `--resolve`.

## Machines

WSL2 or a Linux virtual machine with `sudo`, `ip` (iproute2), `iptables`, `ss`, `curl` and Node.js 24. A Codespace may refuse network namespaces (not tested). On macOS `setup.sh` refuses to run, but the first test of each part reads your file and runs.

## Start

```bash
cat challenges/challenge-18-page-will-not-load/setup.sh
bash challenges/challenge-18-page-will-not-load/setup.sh
bash challenges/challenge-18-page-will-not-load/ask.sh
```

`ask.sh` prints `shop.lnx-c18.test is 192.0.2.10`, then `000` and `curl exit 28: timed out`.

## The missions

| Part | Mission | You change | Then |
|---|---|---|---|
| `part-1-the-name` | point the name at the shop server's end of the cable | `hosts` | `ask.sh` |
| `part-2-the-bound-address` | make daftar-api listen on every address of the shop server | `web.env` | `setup.sh`, then `ask.sh` |
| `part-3-the-firewall` | remove the rule that drops port 8080, and prove the page loads | `firewall.sh` | `setup.sh`, then `ask.sh --save` |

Each part has a `test.mjs`. Run them in order:

```bash
node --test challenges/challenge-18-page-will-not-load/part-1-the-name/test.mjs
node --test challenges/challenge-18-page-will-not-load/part-2-the-bound-address/test.mjs
node --test challenges/challenge-18-page-will-not-load/part-3-the-firewall/test.mjs
```

## Done when

All three tests pass on Linux (7 of 7), `sandbox/c18/ticket-proof.txt` says `200 10.18.0.2`, and `facts.json` holds `c18.p1.address_name`, `c18.p2.bind_name` and `c18.p3.status_code`.

## Clean up

```bash
bash challenges/challenge-18-page-will-not-load/undo.sh
bash toolkit/cleanup.sh 18
```
