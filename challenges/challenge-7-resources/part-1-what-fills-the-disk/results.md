# Recorded run: challenge 7, part 1

Recorded on macOS 26.6 with bash 3.2.57 and Node.js 26.4.0 on 2026-11-15, from the root of a copy of the repository in a scratch folder. On a Mac, `du -h` pads sizes with a leading space; GNU `du` on Ubuntu does not. The tab between a size and its path is shown here as two spaces. The `df -h` line at the end is constructed for Ubuntu 24.04 from the documented format, not recorded, and is to be re-recorded.

| # | Command | Output | Note |
|---|---|---|---|
| 1 | `bash challenges/challenge-7-resources/part-1-what-fills-the-disk/make-tree.sh` | `wrote 200 MB in 76 files under sandbox/c7/p1` | random bytes, so no file system can compress them away |
| 2 | `cd sandbox/c7/p1 && du -sh *` | ` 52M  logs` / `7.7M  node_modules` / ` 32K  notes.txt` / ` 38M  uploads` | `*` skips `.cache` |
| 3 | `ls -a` | `.` / `..` / `.cache` / `logs` / `node_modules` / `notes.txt` / `uploads` | the hidden folder is there |
| 4 | `du -h -d 1 . \| sort -rh` | `200M  .` / `103M  ./.cache` / ` 52M  ./logs` / ` 38M  ./uploads` / `7.7M  ./node_modules` | the hidden folder holds the most |
| 5 | `find . -type f -exec du -h {} + \| sort -rn \| head -3` | `900K  ./.cache/npm/_cacache/index-v5/entry-20` / `900K  ./.cache/npm/_cacache/index-v5/entry-19` / `900K  ./.cache/npm/_cacache/index-v5/entry-18` | `-n` read 900K as 900 and 60M as 60 |
| 6 | `bash .../part-1-what-fills-the-disk/biggest.sh` (starter, from the repository root) | the three `900K` lines of step 5, then ` 52M  logs` | both planted faults |
| 7 | `bash .../part-1-what-fills-the-disk/reference/biggest.sh` | ` 60M  ./.cache/npm/_cacache/content-v2/big-1.tgz` / ` 40M  ./logs/app.log` / ` 30M  ./uploads/video.mp4` / `103M  ./.cache` | the right answer |
| 8 | `C7_KEEP_FREE_GB=999999 bash .../make-tree.sh; echo "exit $?"` | `refusing to write: 516963 MB free here, and this needs 200 MB plus 999999 GB left over.` / `Free some space first (chapter 11.2), or run it on a machine with more room.` / `exit 1` | the free-space guard |
| 9 | `node --test challenges/challenge-7-resources/part-1-what-fills-the-disk/test.mjs` (starter) | `✔ make-tree.sh refuses to write when too little space would be left` / `✔ make-tree.sh wrote about 200 MiB under sandbox/c7/p1` / `✔ biggest.sh prints four lines: three files, then one folder` / `✖ biggest.sh names the three biggest files, biggest first` / `✖ biggest.sh names the folder that holds the most space, hidden or not` / `ℹ pass 3` / `ℹ fail 2` | first message: `Your top three include .cache/npm/_cacache/index-v5/entry-20, ...: files of 800 or 900 KiB. sort -n read 900K as 900 and 60M as 60.` |
| 10 | `LNX_REFERENCE=1 node --test challenges/challenge-7-resources/part-1-what-fills-the-disk/test.mjs` | five `✔` lines / `ℹ tests 5` / `ℹ pass 5` / `ℹ fail 0` | facts: `c7.p1.total_mb` 200, `c7.p1.biggest_file_mb` 60, `c7.p1.top_folder_mb` 103 |

Constructed for Ubuntu 24.04 (not recorded), user `amina`, a 10 GB virtual machine:

| Command | Output |
|---|---|
| `df -h .` | `Filesystem      Size  Used Avail Use% Mounted on` / `/dev/sda1       9.6G  7.1G  2.5G  74% /` |
