# Challenge 6, part 2: a port and a name

Two problems that look alike from the outside. In the first, your app will not start, because another program already holds its port. In the second, your app runs fine, but people reach it by a name, and the name points to the wrong place, so every request waits and gives up. Both end in "it does not work". The commands from chapters 10.2 to 10.5 tell them apart in a minute.

## The idea

One port on one address belongs to one program. When a second program asks for it, the system says no, and Node.js reports `EADDRINUSE`. The fix is not to guess: find who holds the port with `lsof` or `ss`, then decide. If it is a forgotten copy of your own app, stop it by its PID (module 5). If it is someone else's program, as it is here, leave it alone and give your app another port.

A name is only a label for an address. Before a program connects to `daftar.test`, it looks the name up: first in the hosts file, `/etc/hosts`, then in DNS (chapter 10.4). If the file says the wrong address, everything after that step goes to the wrong place. Editing `/etc/hosts` needs `sudo`, so in this part you use a hosts file of your own, in this folder. `lookup.mjs` reads it the way the system reads `/etc/hosts`, and `ask.sh` hands the address to curl with `--resolve`, which tells curl to use that address for the name instead of asking DNS.

## Steps

Run every command from the root of your repository. Stop the part 1 server first if it still runs.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-6-network/part-2-port-and-name/test.mjs` | `fail 4`; the first failure names the program that holds port 3006 |
| 2 | `bash challenges/challenge-6-network/part-2-port-and-name/start-squatter.sh` | `Another program now uses port 3006. Start daftar-api and read what it says.` |
| 3 | `bash challenges/challenge-6-network/start-api.sh challenges/challenge-6-network/part-2-port-and-name/api.env` | `daftar-api did not start. It said:` and `daftar-api: port 3006 is already in use` |
| 4 | `lsof -i :3006`, or on Linux `ss -ltnp 'sport = :3006'` | one listening `node` process, with its PID |
| 5 | `ps -o pid,ppid,command -p PID` | `node lnx-c6-squatter.mjs 3006`: not daftar-api |
| 6 | `curl -s localhost:3006/` | `reports service, not daftar-api`: the port answers, but it is not your app |
| 7 | Change `api.env` so daftar-api can start next to the program that holds 3006, then run step 3 again | `daftar-api 1.0.0 listening on 127.0.0.1:3016 (pid ...)` |
| 8 | `node challenges/challenge-6-network/part-2-port-and-name/lookup.mjs daftar.test` | `192.0.2.10 daftar.test` |
| 9 | `bash challenges/challenge-6-network/part-2-port-and-name/ask.sh daftar.test 3016 /health` | after 2 seconds, `curl: (28) ... Timeout was reached` and `curl exit 28: timed out` |
| 10 | Fix the file `hosts` so `daftar.test` reaches your app, then run step 9 again | `daftar.test is 127.0.0.1` and `answered 200` |
| 11 | `kill $(cat sandbox/c6/api.pid)` | your daftar-api stops; the squatter keeps its port |
| 12 | `node --test challenges/challenge-6-network/part-2-port-and-name/test.mjs` | `pass 4` |
| 13 | `kill $(cat sandbox/c6/squatter.pid)` | the squatter stops |

<details><summary>Hint</summary>

Port: the program that holds 3006 is not yours, so leave it and give daftar-api another port, for example `PORT=3016`. Name: `192.0.2.10` is from `192.0.2.0/24`, a block of addresses kept for documentation and examples (RFC 5737). No machine answers there, so curl waits for the whole `--connect-timeout` and gives up: a timeout, not a refusal. On a machine with no route out at all, curl may stop sooner with exit 7. Either way, the address is wrong, not the app: point `daftar.test` at `127.0.0.1` in `hosts`.

</details>

If the name is missing from the file, `lookup.mjs` exits 2, as `getent hosts` does, and `ask.sh` says the name points nowhere. A browser would say it could not find the server, and curl says `Could not resolve host`.

## What the test checks

If nothing holds port 3006, the test starts its own squatter there, so the clash is the same on every machine. Then it checks four things: the port in your `api.env` is free; daftar-api starts on it; `daftar.test` in your `hosts` file points to an address of this machine; and `ask.sh daftar.test PORT /health` gets 200. It stops the squatter and the server it started, by their PIDs. It never reads or changes `/etc/hosts`.

## Where each number comes from

| Fact | From |
|---|---|
| `c6.p2.port_number` | the `PORT` line in your `api.env` |
| `c6.p2.status_code` | the status `ask.sh` got for `/health` by name: 200 |
| `c6.p2.total_ms` | curl's `time_total` for that request, in milliseconds |

## Runs on

WSL2, a Linux virtual machine, a Codespace and macOS. On macOS, `ss` does not exist: use `lsof -i :3006` in step 4. One more difference: on macOS, a program may listen on `0.0.0.0:3006` while another holds `127.0.0.1:3006`, where Linux refuses with `EADDRINUSE`. That is why this part keeps `HOST=127.0.0.1` in `api.env`, and why the test checks the port by connecting to it.
