# Challenge 6, part 1: the bound address

Your app answers `curl localhost:3006` on your machine, and a phone or a teammate on the same Wi-Fi gets nothing. Nothing is broken: the app does exactly what it was told. daftar-api listens on `127.0.0.1` unless you tell it otherwise, on purpose, so that nobody else can reach it while you are still building. This part shows you how to see which address a server listens on, and how to open it to the network when you mean to.

## The idea

A machine has more than one address. `127.0.0.1` is **loopback**: every machine has it, and it always means "this machine", so only programs on the same machine can use it. Your network address, for example `192.168.1.23` on home Wi-Fi, is the one other machines use. A server chooses which of these addresses it listens on when it starts. That choice is the **bound address**.

`0.0.0.0` in a server's settings means "every address this machine has": loopback, Wi-Fi, a cable, all of them. So `HOST=0.0.0.0` lets other machines in, and so does the network address itself. The cost is real: on a café Wi-Fi, every stranger on that network can now try your app. Bind to the network only on a network you trust, and let a firewall decide who may connect (chapter 10.6).

## Steps

Run every command from the root of your repository. On macOS, steps 4 and 6 differ: see the table at the end.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-6-network/part-1-bound-address/test.mjs` | `pass 1`, `fail 2`: the first failure says what `api.env` is missing |
| 2 | `cat challenges/challenge-6-network/part-1-bound-address/api.env` | `PORT=3006` and no `HOST` line |
| 3 | `bash challenges/challenge-6-network/start-api.sh challenges/challenge-6-network/part-1-bound-address/api.env` | `daftar-api 1.0.0 listening on 127.0.0.1:3006 (pid ...)`, then `Stop it with: kill ...` |
| 4 | `ss -ltn 'sport = :3006'` | a `LISTEN` line with `127.0.0.1:3006` under Local Address |
| 5 | `curl -s localhost:3006/health` | `ok` |
| 6 | `LAN=$(hostname -I \| awk '{print $1}')`, then `curl -s -o /dev/null -w '%{http_code}\n' "http://$LAN:3006/health"; echo "exit $?"` | `000` and `exit 7`: refused, because nothing listens on that address |
| 7 | `kill $(cat sandbox/c6/api.pid)` | nothing; the server has stopped |
| 8 | Change `api.env` so the server listens on every address this machine has | |
| 9 | Run step 3 again, then step 4 | `listening on 0.0.0.0:3006`, and `0.0.0.0:3006` in `ss` |
| 10 | Run step 6 again | `200` and `exit 0` |
| 11 | `kill $(cat sandbox/c6/api.pid)` | |
| 12 | `node --test challenges/challenge-6-network/part-1-bound-address/test.mjs` | `pass 3` |

`$LAN` holds your machine's first network address, so you never need to type it. If step 6 prints nothing for `$LAN`, your machine has no network address right now: join a Wi-Fi network and try again.

<details><summary>Hint</summary>

The starter `api.env` has no `HOST` line, so daftar-api uses its own default, `127.0.0.1`. Add the line `HOST=0.0.0.0`.

</details>

Instead of `0.0.0.0` you may use the network address itself, for example `HOST=192.168.1.23`. Then other machines can connect, but `localhost` cannot, because the server no longer listens on loopback. Try it once and see step 5 fail.

## Which machine can really reach it

The test connects from your own machine to your own network address. That proves the bound address is right, which is the part you control in daftar-api. A phone on the same Wi-Fi may still be stopped by something in between:

- **WSL2 in its default NAT mode**: the network address inside WSL2 (often `172.x.x.x`) belongs to a small virtual network inside Windows. Your phone cannot reach it. Windows forwards `localhost` to WSL2, but not the Wi-Fi address. Chapter 10.2 names the two ways in: mirrored networking on Windows 11 22H2 and later, or a port proxy, and both need a Windows firewall rule (chapter 10.6).
- **A virtual machine** on a private network inside your laptop is in the same position: other devices see the laptop, not the VM.
- **A firewall** on the machine drops the packets: the phone waits and gives up. Chapter 10.6.

## What the test checks

The test reads `PORT` and `HOST` from your `api.env`, checks that `HOST` is set and is not a loopback address, then starts daftar-api with that `HOST` on a free port and asks for `/health` on your machine's first network address (not `127.0.0.1`). It stops the server it started, by its PID, even when a test fails.

## Where each number comes from

| Fact | From |
|---|---|
| `c6.p1.bind_host_name` | the `HOST` line in your `api.env` |
| `c6.p1.lan_status_code` | the status of `GET /health` on your network address: 200 |

## Runs on

WSL2, a Linux virtual machine, a Codespace and macOS. On macOS:

| Step | On macOS |
|---|---|
| 4 | `ss` does not exist. Use `lsof -nP -iTCP:3006 -sTCP:LISTEN`: the NAME column says `127.0.0.1:3006`, and `*:3006` after the fix |
| 6 | `LAN=$(ipconfig getifaddr en0)`; `en0` is usually the Wi-Fi |
