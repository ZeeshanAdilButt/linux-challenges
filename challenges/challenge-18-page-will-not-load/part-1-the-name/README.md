# Part 1: the name

The office asks for `http://shop.lnx-c18.test:8080/`. A request starts with a name, so check the name first. Chapter 10.4: the system reads `/etc/hosts` before DNS, and the first line that names a host wins. Here the office desk's hosts lines are in this folder's `hosts`, so nothing on your machine changes.

## Steps

| # | Command | What you should see |
|---|---|---|
| 1 | `bash challenges/challenge-18-page-will-not-load/ask.sh` | `shop.lnx-c18.test is 192.0.2.10`, then `curl exit 28: timed out` |
| 2 | `cat challenges/challenge-18-page-will-not-load/part-1-the-name/hosts` | one line, `192.0.2.10 shop.lnx-c18.test` |
| 3 | `sudo ip netns exec lnx-c18-web ip -br addr` | `lnx-c18-veth1@if...  UP  10.18.0.2/24 ...`, the shop server's address |
| 4 | change the address on that line in `hosts` to the shop server's address, and keep one line | |
| 5 | `bash challenges/challenge-18-page-will-not-load/ask.sh` | `shop.lnx-c18.test is 10.18.0.2`, still `timed out`: parts 2 and 3 are next |
| 6 | `node --test challenges/challenge-18-page-will-not-load/part-1-the-name/test.mjs` | 2 of 2 pass |

`192.0.2.10` is in a block kept for documentation (RFC 5737), so no machine answers there and curl waits until it gives up. That is a timeout, not a refusal.

## The test

- `hosts names shop.lnx-c18.test on exactly one line`
- `shop.lnx-c18.test points at the shop server, 10.18.0.2` (saves `c18.p1.address_name`)

Both read the file with `lookup.mjs`, the way `ask.sh` does, so they run on macOS too. On the starter, the first passes and the second fails.
