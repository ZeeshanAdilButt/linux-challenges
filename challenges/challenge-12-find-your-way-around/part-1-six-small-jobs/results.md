# Reference run: challenge 12

**Recorded on macOS 26.6 with bash 3.2.57 and Node.js 26.4.0 on 2026-11-15**, in a scratch copy of the repository. On Ubuntu the steps and results are the same, `ls --help` exists, the inode number differs, and GNU tar lists the archive in its own order.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `bash challenges/challenge-12-find-your-way-around/part-1-six-small-jobs/setup.sh` | `the machine is ready in sandbox/c12/office: start with cat sandbox/c12/office/HANDOVER.txt` | recorded |
| 2 | `cd sandbox/c12/office && find bookshop -name shop.conf` | `bookshop/old-site/shop.conf` / `bookshop/app/config/shop.conf` | recorded; two files share the name |
| 3 | `find bookshop -name shop.conf -mtime -7` | `bookshop/app/config/shop.conf` | recorded; the old site's copy is dated 2024-10-10 |
| 4 | `find bookshop/* -type f -size +5M` | `bookshop/old-site/backup.tar` / `bookshop/data/exports/stock-2025.csv` | recorded; the shell's `*` left out `.cache` |
| 5 | `find bookshop -type f -size +5M` | `bookshop/old-site/backup.tar` / `bookshop/.cache/thumbs.bin` / `bookshop/data/exports/stock-2025.csv` | recorded; the hidden file is found |
| 6 | `ls -S bookshop/data/orders` | `order-1002.csv` / `order-1004.csv` / `order-1003.csv` / `order-1001.csv` / `order-1005.csv` | recorded; biggest first, 2210 bytes |
| 7 | `cd bookshop/app && ln -sf releases/v2 current; ls releases/v1; readlink current` | `run.sh` / `v2` / `releases/v1` | recorded; the mistake: without `-n`, ln made a link `v2` inside `v1`, and `current` did not move |
| 8 | `rm releases/v1/v2 && ln -sfn releases/v2 current && readlink current && ./current/run.sh` | `releases/v2` / `bookshop v2` | recorded |
| 9 | `cd ../.. && ln bookshop/app/config/shop.conf desk/shop.conf && ls -i bookshop/app/config/shop.conf desk/shop.conf` | `29697552 bookshop/app/config/shop.conf` / `29697552 desk/shop.conf` | recorded; one inode, two names |
| 10 | `tar -czf desk/orders.tar.gz -C bookshop/data orders && tar -tzf desk/orders.tar.gz` | `orders/` / `orders/order-1004.csv` / `orders/order-1005.csv` / `orders/order-1002.csv` / `orders/order-1003.csv` / `orders/order-1001.csv` | recorded; bsdtar order |
| 11 | `node --test challenges/challenge-12-find-your-way-around/part-1-six-small-jobs/test.mjs` (starter) | `ℹ tests 8` / `ℹ pass 2` / `ℹ fail 6` | recorded |
| 12 | the same test with the six commands in `missions.sh` | `ℹ tests 8` / `ℹ pass 8` / `ℹ fail 0` | recorded; facts `c12.p1.big_files_count` 3, `c12.p1.largest_order_bytes` 2210, `c12.p1.config_links_count` 2, `c12.p1.archive_entries_count` 6 |
