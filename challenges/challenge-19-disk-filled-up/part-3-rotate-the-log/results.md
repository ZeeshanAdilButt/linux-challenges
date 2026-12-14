# Part 3 results

Row 1 recorded on macOS 26.6 on 2026-11-15. Rows 2 to 4 constructed from logrotate's documented behaviour (logrotate(8), copytruncate and compress) and the format of `ls -l`, not recorded, because macOS has no logrotate. To be re-recorded on Ubuntu 24.04 (logrotate 3.21).

| # | Command | Output | Note | Kind |
|---|---|---|---|---|
| 1 | `LNX_REFERENCE=1 node --test .../part-3-rotate-the-log/test.mjs` | `✔ logrotate.conf rotates access.log with compress, a rotate count and copytruncate`<br>`﹣` two tests `# needs logrotate: Ubuntu has it ...; macOS has none` | `c19.p3.copies_count` was 7 | recorded |
| 2 | `bash .../rotate.sh` | `+ logrotate -f -s sandbox/c19/logrotate.state sandbox/c19/logrotate.conf` | logrotate prints nothing more when it works | constructed |
| 3 | `ls -l sandbox/c19/log` | `-rw-r--r-- 1 amina amina      284 Nov 15 10:20 access.log`<br>`-rw-r--r-- 1 amina amina    84512 Nov 15 10:20 access.log.1.gz`<br>`-rw-r--r-- 1 amina amina       42 Nov 15 10:15 debug.log`<br>`-rw-r--r-- 1 amina amina        6 Nov 15 10:15 worker.pid` | 40 MiB of identical lines gzip to very little | constructed |
| 4 | `stat -c '%s' sandbox/c19/log/access.log` (twice, 4 s apart) | `284`, then `426` | the worker still writes to `access.log` | constructed |
