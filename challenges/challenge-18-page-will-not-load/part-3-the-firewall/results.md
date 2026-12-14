# Part 3 results

Rows 1 to 4 constructed from the documented output formats of iptables (iptables(8), iptables 1.8.10) and of `ask.sh`, not recorded. To be re-recorded on Ubuntu 24.04. Row 5 recorded on macOS 26.6 on 2026-11-15.

| # | Command | Output | Note | Kind |
|---|---|---|---|---|
| 1 | `sudo ip netns exec lnx-c18-web iptables -L INPUT -n -v --line-numbers` | `Chain INPUT (policy ACCEPT 0 packets, 0 bytes)`<br>`num   pkts bytes target     prot opt in     out     source               destination`<br>`1        0     0 ACCEPT     0    --  lo     *       0.0.0.0/0            0.0.0.0/0`<br>`2        0     0 ACCEPT     1    --  *      *       0.0.0.0/0            0.0.0.0/0`<br>`3        0     0 ACCEPT     6    --  *      *       0.0.0.0/0            0.0.0.0/0            tcp dpt:22`<br>`4        2   120 DROP       6    --  *      *       0.0.0.0/0            0.0.0.0/0            tcp dpt:8080` | after one `ask.sh`: two packets dropped by rule 4 | constructed |
| 2 | `sudo ip netns exec lnx-c18-web iptables -D INPUT 4` | (nothing) | deletes the live rule | constructed |
| 3 | `bash .../ask.sh --save` | `shop.lnx-c18.test is 10.18.0.2 (from part-1-the-name/hosts)`<br>`200 10.18.0.2`<br>`answered: the name, the bound address and the firewall all let the request through.` | after parts 1 and 2 and the live delete | constructed |
| 4 | `cat sandbox/c18/ticket-proof.txt` | `200 10.18.0.2` | the proof for the ticket | constructed |
| 5 | `node --test .../part-3-the-firewall/test.mjs` | `✖ firewall.sh no longer drops port 8080, and keeps its guard and the SSH rule`<br>`﹣` two tests `# needs Linux` | starter on macOS: fail 1, skipped 2; the reference passes 1, skipped 2 | recorded |
