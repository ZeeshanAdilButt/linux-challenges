# Challenge 12: find your way around (six small jobs)

It is your first week at Corner Books, a small bookshop, and you are handed a machine you have never seen. Nobody has time to show you where things are. The handover note asks for six small jobs, and each one uses a skill from modules 2 to 4: find a file by name and age, list the big files, read help for an option, move a release link, make a hard link and pack an archive. This is the same scenario as the desktop lab "Find your way around a new machine" (`linux-lab-find-your-way-around`), set up in your own repository.

## The idea

Nothing here is new. `find` walks a folder and tests each name, its age with `-mtime` and its size with `-size`. `--help` and `grep -i` find an option you do not remember. A symbolic link holds a name, so moving `current` from one release to another is one `ln -sfn`. A hard link is a second name for the same inode, and `ls -i` proves it. `tar -czf` packs a folder, and `-C` decides how the names inside start. Chapters 2.4, 3.3 and 3.6 teach each one.

## The safety rules

Everything this part writes is under `sandbox/c12/`. Clean up with `bash toolkit/cleanup.sh 12`. Nothing here needs `sudo`. `setup.sh` replaces an old copy of the same name, and only inside `sandbox/c12`.

## Steps

Run every command from the root of your repository, `~/linux-challenges`, unless a step says `cd`.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-12-find-your-way-around/part-1-six-small-jobs/test.mjs` | `pass 2`, `fail 6`: the machine is made, and the six missions are still TODO |
| 2 | `bash challenges/challenge-12-find-your-way-around/part-1-six-small-jobs/setup.sh` | `the machine is ready in sandbox/c12/office` |
| 3 | `cd sandbox/c12/office && cat HANDOVER.txt` | three lines: the shop lives in `bookshop`, the app reads `shop.conf`, your desk is `desk` |
| 4 | Mission 1: `find bookshop -name shop.conf`, then add `-mtime -7` | two paths, then only `bookshop/app/config/shop.conf` |
| 5 | Mission 2: `find bookshop -type f -size +5M` | three files, one of them `bookshop/.cache/thumbs.bin`. Try `find bookshop/*` too and see which one is missing |
| 6 | Mission 3: `ls --help \| grep -i size` (on macOS, `man ls` and search for `size`), then list `bookshop/data/orders` biggest first | the option `-S`, then `order-1002.csv` first |
| 7 | Mission 4: `cd bookshop/app && ls -l`, move `current` to `releases/v2`, then `readlink current` and `./current/run.sh` | `releases/v2` and `bookshop v2`. If `ls releases/v1` now shows `v2`, you forgot `-n`: remove `releases/v1/v2` and try again |
| 8 | Mission 5: back in `sandbox/c12/office`, `ln bookshop/app/config/shop.conf desk/shop.conf`, then `ls -i` on both | the same number in front of both names |
| 9 | Mission 6: `tar -czf desk/orders.tar.gz -C bookshop/data orders`, then `tar -tzf desk/orders.tar.gz` | `orders/` and five `.csv` files |
| 10 | `cd ~/linux-challenges` and write the six commands into `missions.sh`, one under each TODO, with `"$shop"` and `"$desk"` | |
| 11 | `node --test challenges/challenge-12-find-your-way-around/part-1-six-small-jobs/test.mjs` | `pass 8`, `fail 0` |

The test runs `setup.sh check`, which makes a fresh machine in `sandbox/c12/check`, and then your `missions.sh` on it. So a command must work on files it has never seen, and a path you typed for `office` fails there. Your own `sandbox/c12/office` is never touched by the test.

## Where each number comes from

| Fact | From |
|---|---|
| `c12.p1.big_files_count` | the number of paths in `desk/big-files.txt`, when it is exactly the three files over 5 MB |
| `c12.p1.largest_order_bytes` | the size of the biggest order, from `fs.statSync` |
| `c12.p1.config_links_count` | the link count of the live `shop.conf` after mission 5, 2 when the hard link is right |
| `c12.p1.archive_entries_count` | the names in `orders.tar.gz` that `tar -tzf` lists, the folder and five files |

## Runs on

WSL2, a Linux virtual machine, a Codespace and macOS. On macOS, `ls --help` is not there: `man ls` has the same `-S`. `stat -c` is `stat -f` on a Mac, which is why the test reads inodes with Node.js. bsdtar on a Mac lists the names inside an archive in another order than GNU tar, and the test sorts them. The rest behaves the same, including the `ln -sf` mistake in step 7.
