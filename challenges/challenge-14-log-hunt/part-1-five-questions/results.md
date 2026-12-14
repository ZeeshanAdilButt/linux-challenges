# Reference run: challenge 14

**Recorded on macOS 26.6 with bash 3.2.57 and Node.js 26.4.0 on 2026-11-15**, in a scratch copy of the repository, from `sandbox/c14/office/logs`. On Ubuntu the numbers are the same, `zcat` works, and `wc -l` and `uniq -c` print fewer spaces in front of a number.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `head -n 2 app.log` | `2026-11-14T08:06:19Z INFO order 2001 paid by sam@cornerbooks.test` / `2026-11-14T08:12:38Z INFO order 2002 paid by lee@cornerbooks.test` | recorded |
| 2 | `grep -c ERROR app.log` | `9` | recorded; mission 1 |
| 3 | `grep -ic error app.log` | `17` | recorded; the wrong answer: lines that mention an error in small letters count too |
| 4 | `zcat access.log.2.gz \| head -n 1` | `zcat: can't stat: access.log.2.gz (access.log.2.gz.Z): No such file or directory` | recorded; macOS only |
| 5 | `gzip -dc access.log.2.gz \| head -n 1` | `2026-11-12T08:02:38Z 10.0.0.22 GET /books/42 200 82ms` | recorded |
| 6 | `awk '$5 == 500 {print $2}' access.log \| sort \| uniq -c \| sort -rn \| head -1` | `   6 10.0.0.7` | recorded; today only, the wrong answer |
| 7 | `{ cat access.log access.log.1; gzip -dc access.log.2.gz access.log.3.gz; } \| awk '$5 == 500 {print $2}' \| sort \| uniq -c \| sort -rn \| head -1` | `  15 10.0.0.9` | recorded; mission 2 |
| 8 | `awk '$4 == "/checkout" && $6 + 0 >= 1000' access.log \| wc -l` | `       6` | recorded; mission 3 |
| 9 | `grep /checkout access.log \| awk '$6 + 0 >= 1000' \| wc -l` | `      10` | recorded; the wrong answer, with `/checkout/help` |
| 10 | `sed -E 's/[a-z0-9.]+@[a-z0-9.]+/[email]/g' app.log > ../hunt/app-for-vendor.log && grep -c @ ../hunt/app-for-vendor.log; grep -m1 gift ../hunt/app-for-vendor.log` | `0` / `2026-11-14T09:18:07Z INFO gift card from [email] to [email]` | recorded; mission 4, both addresses on a gift card line |
| 11 | `tar -tzf ../archive/logs-2025-q1.tar.gz` | `2025-01/` / `2025-01/app.log` / `2025-02/` / `2025-02/app.log` / `2025-03/` / `2025-03/app.log` | recorded |
| 12 | `mkdir -p ../hunt/restore && tar -xzf ../archive/logs-2025-q1.tar.gz -C ../hunt/restore 2025-03/app.log && find ../hunt/restore -type f` | `../hunt/restore/2025-03/app.log` | recorded; mission 5 |
| 13 | `node --test challenges/challenge-14-log-hunt/part-1-five-questions/test.mjs` (starter) | `ℹ pass 1` / `ℹ fail 5` | recorded with `tools/test-all.sh` |
| 14 | the same test with the reference `hunt.sh` | `ℹ pass 6` / `ℹ fail 0` | recorded with `tools/test-all.sh`; facts `c14.p1.error_lines_count` 9, `c14.p1.top_ip_errors_count` 15, `c14.p1.slow_checkout_count` 6, `c14.p1.hidden_addresses_count` 88 |
