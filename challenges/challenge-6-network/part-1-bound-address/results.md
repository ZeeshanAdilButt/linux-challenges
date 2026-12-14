# Recorded run: challenge 6, part 1

Recorded on macOS 26.6 with bash 3.2.57 and Node.js 26.4.0 on 2026-11-15, from the root of a copy of the repository. On the Mac, `ss` does not exist, so the listening address was read with `lsof`, cut to four columns so that the user name is not shown, and `$LAN` came from `ipconfig getifaddr en0`. The Mac's own address is never printed: where curl printed it, it is replaced by `$LAN`. Test durations are cut. The `ss` rows at the end are constructed for Ubuntu 24.04 from the documented format of ss(8), not recorded, with the made-up user `amina` and address `192.168.1.23`; to be re-recorded on Ubuntu 24.04.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `node --test challenges/challenge-6-network/part-1-bound-address/test.mjs` | `✔ api.env sets a PORT for daftar-api` / `✖ HOST in api.env is an address other machines can reach` / `✖ daftar-api answers /health on this machine's network address` / `ℹ pass 1` / `ℹ fail 2` | recorded; the first failure says `api.env has no HOST line, so daftar-api listens on its default, 127.0.0.1` |
| 2 | `bash challenges/challenge-6-network/start-api.sh challenges/challenge-6-network/part-1-bound-address/api.env` | `daftar-api 1.0.0 listening on 127.0.0.1:3006 (pid 24568)` / `Stop it with: kill 24568` | recorded |
| 3 | `curl -s localhost:3006/health` | `ok` | recorded; loopback works |
| 4 | `lsof -nP -iTCP:3006 -sTCP:LISTEN \| awk '{print $1, $2, $8, $9, $10}'` | `COMMAND PID NODE NAME` / `node 24568 TCP 127.0.0.1:3006 (LISTEN)` | recorded; bound to loopback only |
| 5 | `LAN=$(ipconfig getifaddr en0)`, then `curl -s -o /dev/null -w '%{http_code}\n' "http://$LAN:3006/health"; echo "exit $?"` | `000` / `exit 7` | recorded; no HTTP answer at all |
| 6 | `curl -sS --connect-timeout 3 "http://$LAN:3006/health"` | `curl: (7) Failed to connect to $LAN port 3006 after 0 ms: Couldn't connect to server` | recorded; refused at once, in 0 ms |
| 7 | `kill $(cat sandbox/c6/api.pid)` | (nothing) | recorded |
| 8 | `bash challenges/challenge-6-network/start-api.sh .../reference/api.env` (with `HOST=0.0.0.0`) | `daftar-api 1.0.0 listening on 0.0.0.0:3006 (pid 24592)` / `Stop it with: kill 24592` | recorded |
| 9 | `lsof -nP -iTCP:3006 -sTCP:LISTEN \| awk '{print $1, $2, $8, $9, $10}'` | `COMMAND PID NODE NAME` / `node 24592 TCP *:3006 (LISTEN)` | recorded; lsof writes every address as `*` |
| 10 | `curl -s -o /dev/null -w '%{http_code}\n' "http://$LAN:3006/health"; echo "exit $?"` | `200` / `exit 0` | recorded |
| 11 | `curl -s localhost:3006/health` | `ok` | recorded; loopback still works |
| 12 | `kill $(cat sandbox/c6/api.pid)` | (nothing) | recorded |
| 13 | `LNX_REFERENCE=1 node --test challenges/challenge-6-network/part-1-bound-address/test.mjs` | `✔ api.env sets a PORT for daftar-api` / `✔ HOST in api.env is an address other machines can reach` / `✔ daftar-api answers /health on this machine's network address` / `ℹ tests 3` / `ℹ pass 3` | recorded; facts `c6.p1.bind_host_name` `0.0.0.0`, `c6.p1.lan_status_code` 200 |

Constructed for Ubuntu 24.04 (not recorded):

| Command | Output |
|---|---|
| `ip -br addr` | `lo               UNKNOWN        127.0.0.1/8 ::1/128` / `wlp2s0           UP             192.168.1.23/24 fe80::5a1c:2bff:fe4d:91a7/64` |
| `ss -ltn 'sport = :3006'` (before) | `State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process` / `LISTEN 0      511        127.0.0.1:3006      0.0.0.0:*` |
| `ss -ltn 'sport = :3006'` (after) | `State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process` / `LISTEN 0      511          0.0.0.0:3006      0.0.0.0:*` |
