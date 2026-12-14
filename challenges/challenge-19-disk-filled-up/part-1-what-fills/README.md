# Part 1: what fills the shop folder

Chapter 11.2: `df` says a file system is full, `du` says what fills it. `du -sh FOLDER/*` looks complete, but the shell expands `*` to visible names only, so a folder whose name starts with a dot is never measured. `du -h -d 1 FOLDER` walks one level down by itself, hidden folders included.

## Steps

| # | Command | What you should see |
|---|---|---|
| 1 | `du -sh sandbox/c19/shop/*` | `20K` orders and `1.0M` uploads, about 1 MB in all |
| 2 | `du -h -d 1 sandbox/c19/shop \| sort -h` | a third folder, `120M sandbox/c19/shop/.thumbs-cache`, and the total `121M` |
| 3 | `bash challenges/challenge-19-disk-filled-up/part-1-what-fills/biggest.sh` | the starter names `uploads`: the planted fault |
| 4 | fix the TODO in `biggest.sh` and run it again | `120M sandbox/c19/shop/.thumbs-cache` |
| 5 | `ls -A sandbox/c19/shop/.thumbs-cache \| head -3` | `batch-1.bin`, `batch-10.bin`, `batch-11.bin`: cached thumbnails, safe to lose |
| 6 | `rm -r sandbox/c19/shop/.thumbs-cache` | nothing; print the path before you run it |
| 7 | `node --test challenges/challenge-19-disk-filled-up/part-1-what-fills/test.mjs` | 3 of 3 pass |

`biggest.sh` only reports. You remove the folder yourself, after you have looked inside, and you remove one folder by name, never a pattern.

## The test

- `biggest.sh is executable, has no TODO left and bash can read it`
- `biggest.sh names the hidden folder that holds the most` (on a small shop of its own in `sandbox/c19/test-p1`, with a visible `exports` folder of 1 MiB and a hidden cache of 3 MiB)
- `in your sandbox/c19/shop the cache is gone, and the uploads and orders stay` (skips until you run `setup.sh`; saves `c19.p1.shop_after_mb`)
