# Part 1 results

Rows 1, 2 and 4 recorded on macOS 26.6 with bash 3.2.57, Node.js 26 and curl on 2026-11-15, in a scratch copy of the repository. Row 3 constructed from the documented output format of `ip -br addr` (ip-address(8)), not recorded. To be re-recorded on Ubuntu 24.04.

| # | Command | Output | Note | Kind |
|---|---|---|---|---|
| 1 | `bash .../ask.sh` | `shop.lnx-c18.test is 192.0.2.10 (from part-1-the-name/hosts)`<br>`000 `<br>`curl: (28) Failed to connect to shop.lnx-c18.test port 8080 after 3004 ms: Timeout was reached`<br>`curl exit 28: timed out. Nothing answered at all: ...` | the starter `hosts`; it took 3.07 s, the `--connect-timeout` | recorded |
| 2 | `node --test .../part-1-the-name/test.mjs` | `✔ hosts names shop.lnx-c18.test on exactly one line`<br>`✖ shop.lnx-c18.test points at the shop server, 10.18.0.2` | starter: pass 1, fail 1 | recorded |
| 3 | `sudo ip netns exec lnx-c18-web ip -br addr` | `lo               UNKNOWN        127.0.0.1/8 ::1/128`<br>`lnx-c18-veth1@if7 UP             10.18.0.2/24 fe80::4c1a:2bff:fe3d:91e2/64` | the shop server's end of the cable | constructed |
| 4 | `LNX_REFERENCE=1 node --test .../part-1-the-name/test.mjs` | `✔ hosts names ...`<br>`✔ shop.lnx-c18.test points at the shop server, 10.18.0.2` | reference: pass 2; `facts.json` holds `c18.p1.address_name: 10.18.0.2` | recorded |
