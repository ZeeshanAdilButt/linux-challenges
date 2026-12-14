# Part 2: the bound address

The name now leads to the shop server, but nothing there answers you. Chapter 10.2: `ss -ltn` shows where a server listens, and `127.0.0.1` is loopback, the address a machine uses to talk to itself. daftar-api reads `HOST` and `PORT` when it starts, and its default `HOST` is `127.0.0.1`.

## Steps

| # | Command | What you should see |
|---|---|---|
| 1 | `sudo ip netns exec lnx-c18-web ss -ltn` | `LISTEN ... 127.0.0.1:8080`: loopback only |
| 2 | change `HOST` in `web.env` so daftar-api listens on every address | |
| 3 | `bash challenges/challenge-18-page-will-not-load/setup.sh` | step 3 prints `daftar-api ... listening on 0.0.0.0:8080`, step 5 shows `0.0.0.0:8080` |
| 4 | `bash challenges/challenge-18-page-will-not-load/ask.sh` | still `timed out`: part 3 is next |
| 5 | `node --test challenges/challenge-18-page-will-not-load/part-2-the-bound-address/test.mjs` | 2 of 2 pass on Linux |

`setup.sh` starts the server afresh each time, so it reads your new `web.env`. A changed file does nothing to a server that is already running.

## The test

- `web.env binds daftar-api beyond loopback, on port 8080` (any machine; saves `c18.p2.bind_name`)
- `inside lnx-c18-web, ss -ltn shows daftar-api on 8080 beyond loopback` (Linux; reads `sandbox/c18/ss.txt`, which `setup.sh` writes)
