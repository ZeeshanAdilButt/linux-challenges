# Part 2 results

Constructed from the documented output formats of `ss` (ss(8)) and of daftar-api's own start line (`daftar-api/server.mjs`), not recorded. To be re-recorded on Ubuntu 24.04. Row 4 recorded on macOS 26.6 on 2026-11-15.

| # | Command | Output | Note | Kind |
|---|---|---|---|---|
| 1 | `sudo ip netns exec lnx-c18-web ss -ltn` | `State  Recv-Q Send-Q Local Address:Port Peer Address:Port`<br>`LISTEN 0      511        127.0.0.1:8080      0.0.0.0:*` | starter `web.env`: loopback only | constructed |
| 2 | `bash .../setup.sh` (step 3 line) | `daftar-api 1.0.0 listening on 0.0.0.0:8080 (pid 4182)` | after `HOST=0.0.0.0` | constructed |
| 3 | `cat sandbox/c18/ss.txt` | `LISTEN 0      511          0.0.0.0:8080      0.0.0.0:*` | the evidence the second test reads | constructed |
| 4 | `node --test .../part-2-the-bound-address/test.mjs` | `✖ web.env binds daftar-api beyond loopback, on port 8080`<br>`﹣ inside lnx-c18-web, ss -ltn shows ... # needs Linux: ...` | starter on macOS: fail 1, skipped 1; the reference passes 1, skipped 1 | recorded |
