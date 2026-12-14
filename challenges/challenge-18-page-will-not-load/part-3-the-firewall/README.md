# Part 3: the firewall, and the proof

The name is right and the server listens on every address, but `ask.sh` still times out. Chapter 10.5: refused means the machine answered and nothing listens; timed out means nothing answered at all. With the right address and a listener, a timeout points at a rule that drops packets. Chapter 10.6 and challenge 6 showed `iptables -L INPUT -n -v --line-numbers`.

## Steps

| # | Command | What you should see |
|---|---|---|
| 1 | `sudo ip netns exec lnx-c18-web iptables -L INPUT -n -v --line-numbers` | rule 4, `DROP 6 ... tcp dpt:8080` |
| 2 | `bash challenges/challenge-18-page-will-not-load/ask.sh`, then step 1 again | the packet counter of rule 4 went up |
| 3 | `sudo ip netns exec lnx-c18-web iptables -D INPUT 4` | nothing; `ask.sh` now prints `200 10.18.0.2` |
| 4 | remove the line that drops port 8080 from `firewall.sh`, so the rule does not come back | |
| 5 | `bash challenges/challenge-18-page-will-not-load/setup.sh` | step 4 loads your `firewall.sh` with no rule for 8080 |
| 6 | `bash challenges/challenge-18-page-will-not-load/ask.sh --save` | `200 10.18.0.2`, also saved in `sandbox/c18/ticket-proof.txt` |
| 7 | `node --test challenges/challenge-18-page-will-not-load/part-3-the-firewall/test.mjs` | 3 of 3 pass on Linux |

Deleting the live rule fixes the page now. Removing the line from `firewall.sh` keeps it fixed after the next setup, the way a server loads its rules at every start. Keep the guard at the top and the SSH line.

## The test

- `firewall.sh no longer drops port 8080, and keeps its guard and the SSH rule` (any machine)
- `the running rules inside lnx-c18-web do not drop port 8080` (Linux; reads `sandbox/c18/rules.txt`)
- `from your machine, shop.lnx-c18.test:8080 answers 200 from 10.18.0.2` (Linux; runs `ask.sh --save`, saves `c18.p3.status_code`)
