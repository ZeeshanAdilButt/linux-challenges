# Part 1 results

Recorded on macOS 26.6 with bash 3.2.57 and Node.js 26 on 2026-11-15, in a scratch copy of the repository, from its root. macOS `du -h` pads sizes with a space, as in ` 20K`; Ubuntu does not. Tabs are shown as two spaces.

| # | Command | Output | Note | Kind |
|---|---|---|---|---|
| 1 | `bash challenges/challenge-19-disk-filled-up/setup.sh` | `made sandbox/c19: a hidden 120 MiB cache in shop/, a 40 MiB access.log,`<br>`and a 100 MiB debug.log that is deleted but still held open by the worker, PID 35768` | | recorded |
| 2 | `du -sh sandbox/c19/shop/*` | ` 20K  sandbox/c19/shop/orders`<br>`1.0M  sandbox/c19/shop/uploads` | the hidden cache is not listed | recorded |
| 3 | `du -h -d 1 sandbox/c19/shop \| sort -h` | ` 20K  sandbox/c19/shop/orders`<br>`1.0M  sandbox/c19/shop/uploads`<br>`120M  sandbox/c19/shop/.thumbs-cache`<br>`121M  sandbox/c19/shop` | du counts the hidden folder | recorded |
| 4 | `bash .../part-1-what-fills/biggest.sh` | `1.0M  sandbox/c19/shop/uploads` | the starter: the planted fault | recorded |
| 5 | `bash .../part-1-what-fills/reference/biggest.sh` | `120M  sandbox/c19/shop/.thumbs-cache` | the reference | recorded |
| 6 | `rm -r sandbox/c19/shop/.thumbs-cache`, then `LNX_REFERENCE=1 node --test .../part-1-what-fills/test.mjs` | `✔` three tests, `ℹ pass 3` | `c19.p1.shop_after_mb` was 1 | recorded |
