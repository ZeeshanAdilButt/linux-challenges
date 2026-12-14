# Challenge 23: namespaces, a process in its own world

Chapter 16.4. The same scenario as the desktop lab "Namespaces: a process in its own world" (`linux-namespaces`), on your own machine. A test program must run without seeing your processes or renaming your machine. You start it as PID 1 of its own world, prove from outside what it can and cannot see, and give a network namespace a cable of its own. No new idea: this practises chapters 15.2 and 15.4, and `/proc` from chapter 14.2.

## Safety

- Everything this challenge makes is named `lnx-c23-`: the box `lnx-c23-box-init` with the hostname `lnx-c23-box`, the network namespace `lnx-c23-ns`, the links `lnx-c23-host` and `lnx-c23-box`, and `sandbox/c23`.
- `box-init.sh` refuses to set a hostname unless the box has its own UTS namespace, so a missing flag cannot rename your machine.
- The scripts run as you and call `sudo` for `unshare`, `nsenter` and `ip`, and say why first. The addresses, `10.123.0.1/24` and `10.123.0.2/24`, are private and touch nothing else.
- Undo: `bash challenges/challenge-23-namespaces/undo.sh` stops the box and removes the namespace and the link, then `bash toolkit/cleanup.sh 23` removes `sandbox/c23`.

## Machines

WSL2 or a Linux virtual machine, with `sudo`, util-linux (`unshare`, `nsenter`, `lsns`), iproute2 and iputils-ping; Ubuntu 24.04 has them all. A Codespace is not tested. macOS has no namespaces: the script checks run, the rest skip.

## Start

```bash
bash challenges/challenge-23-namespaces/setup.sh
```

It checks the tools, looks for a box or namespace left from an earlier run, and saves your own shell's namespace links in `sandbox/c23/setup.txt`.

## Missions

| Mission | Part folder | Your file | Done when |
|---|---|---|---|
| 1. Start the box as PID 1 in its own PID, hostname and mount namespaces | `part-1-start-the-box` | `start-box.sh` | `nspid=1` and `box_hostname=lnx-c23-box` |
| 2. Save what the box sees from inside, with `nsenter` | `part-2-prove-what-it-sees` | `prove.sh` | `box_procs` of 3 or fewer |
| 3. Read two namespace links and say what they share | `part-2-prove-what-it-sees` | `prove.sh` | `same_net=yes`, the rest `no` |
| 4. Make the network namespace `lnx-c23-ns` with one end of a veth pair inside | `part-3-a-network-of-its-own` | `net.sh` | `ifaces_inside=lnx-c23-box lo` |
| 5. Give both ends an address and ping across | `part-3-a-network-of-its-own` | `net.sh` | `3 received` |

Run the parts in order: part 2 reads the box that part 1 started. Each part's `test.mjs` checks your script on any machine and your run's evidence on Linux:

```bash
node --test challenges/challenge-23-namespaces/part-1-start-the-box/test.mjs
```

## Commit

```bash
git add challenges/challenge-23-namespaces facts.json
git commit -m "Challenge 23: a process in its own world"
```
