# Recorded run: challenge 6, part 2

Recorded on macOS 26.6 with bash 3.2.57 and Node.js 26.4.0 on 2026-11-15, from the root of a copy of the repository. The reference `api.env` and `hosts` were used where the note says so, with `LNX_HOSTS` pointing `ask.sh` at the reference `hosts`. Test durations are cut. PIDs differ on every run. The `ss` and `lsof -i` rows at the end are constructed for Ubuntu 24.04 from the documented formats, not recorded, with the made-up user `amina`; to be re-recorded on Ubuntu 24.04.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `node --test challenges/challenge-6-network/part-2-port-and-name/test.mjs` | `✖ the port in api.env is not held by another program` / `✖ daftar-api starts on the port in api.env` / `✖ daftar.test points to an address of this machine` / `✖ ask.sh reaches daftar-api by its name` / `ℹ pass 0` / `ℹ fail 4` | recorded; the first message: `Port 3006 is already held by PID 25201 (node lnx-c6-squatter.mjs 3006)` |
| 2 | `bash challenges/challenge-6-network/part-2-port-and-name/start-squatter.sh` | `Another program now uses port 3006. Start daftar-api and read what it says.` | recorded |
| 3 | `bash challenges/challenge-6-network/start-api.sh challenges/challenge-6-network/part-2-port-and-name/api.env` | `daftar-api did not start. It said:` / `  daftar-api: port 3006 is already in use` | recorded; exit 1 |
| 4 | `lsof -t -iTCP:3006 -sTCP:LISTEN` | `25252` | recorded; only the PID |
| 5 | `ps -o pid,ppid,command -p 25252` | `  PID  PPID COMMAND` / `25252     1 node lnx-c6-squatter.mjs 3006` | recorded; not daftar-api |
| 6 | `curl -s localhost:3006/` | `reports service, not daftar-api` | recorded; the port answers, with another program |
| 7 | `bash challenges/challenge-6-network/start-api.sh .../reference/api.env` (`PORT=3016`) | `daftar-api 1.0.0 listening on 127.0.0.1:3016 (pid 25284)` / `Stop it with: kill 25284` | recorded |
| 8 | `node challenges/challenge-6-network/part-2-port-and-name/lookup.mjs daftar.test; echo exit $?` | `192.0.2.10 daftar.test` / `exit 0` | recorded; the starter `hosts` |
| 9 | `node .../lookup.mjs daftar.tset; echo exit $?` | `exit 2` | recorded; a name that is not in the file, like `getent hosts` |
| 10 | `bash challenges/challenge-6-network/part-2-port-and-name/ask.sh daftar.test 3016 /health` | `daftar.test is 192.0.2.10 (from the file hosts)` / `curl: (28) Failed to connect to daftar.test port 3016 after 2003 ms: Timeout was reached` / `curl exit 28: timed out. Nothing answered at all: the address may lead nowhere, or a firewall drops the packets.` | recorded; exit 28 after the 2 s connect timeout |
| 11 | `LNX_HOSTS=.../reference/hosts bash .../ask.sh daftar.test 3016 /health` | `daftar.test is 127.0.0.1 (from the file hosts)` / `GET http://daftar.test:3016/health answered 200 in 4 ms (connected after 0 ms)` | recorded; exit 0 |
| 12 | `LNX_HOSTS=.../reference/hosts bash .../ask.sh daftar.test 3026 /health` | `daftar.test is 127.0.0.1 (from the file hosts)` / `curl: (7) Failed to connect to daftar.test port 3026 after 0 ms: Couldn't connect to server` / `curl exit 7: refused or no route. Is anything listening on 127.0.0.1:3026? Check with ss -ltn or lsof -i :3026.` | recorded; the right name, a port where nothing listens: refused in 0 ms |
| 13 | `kill $(cat sandbox/c6/api.pid)` | (nothing) | recorded |
| 14 | `LNX_REFERENCE=1 node --test challenges/challenge-6-network/part-2-port-and-name/test.mjs` | `✔ the port in api.env is not held by another program` / `✔ daftar-api starts on the port in api.env` / `✔ daftar.test points to an address of this machine` / `✔ ask.sh reaches daftar-api by its name` / `ℹ tests 4` / `ℹ pass 4` | recorded; facts `c6.p2.port_number` 3016, `c6.p2.status_code` 200, `c6.p2.total_ms` 4 |
| 15 | `kill $(cat sandbox/c6/squatter.pid)` | (nothing) | recorded |

Constructed for Ubuntu 24.04 (not recorded):

| Command | Output |
|---|---|
| `ss -ltnp 'sport = :3006'` | `State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process` / `LISTEN 0      511        127.0.0.1:3006      0.0.0.0:*     users:(("node",pid=5120,fd=18))` |
| `lsof -i :3006` | `COMMAND  PID  USER   FD   TYPE DEVICE SIZE/OFF NODE NAME` / `node    5120 amina   18u  IPv4  52731      0t0  TCP localhost:3006 (LISTEN)` |
