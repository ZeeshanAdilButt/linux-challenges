# Challenge 7, part 1: what fills the disk

`npm install` stops with `ENOSPC: no space left on device`, and `df -h` says the disk is 100% used. The quick move is to delete whatever looks big, often the wrong thing. This part teaches you to measure first: find the three biggest files and the folder that holds most of the space, with `du` and `sort`, on a tree whose sizes the test knows exactly.

## The idea

`df` answers "how full is each disk". `du` answers "how much does this folder use", one folder at a time. So you start with `df` to find the full disk, then walk down with `du` until you reach the files. Two traps catch almost everyone, and you will meet both in steps 3 to 7.

<details><summary>Hint</summary>

`*` in the shell does not match names that start with a dot, so `du -sh *` never counts a hidden folder such as `.cache` or `.npm`. And `sort -n` reads only the number, so `900K` sorts above `60M`; `sort -h` reads the K, M and G.

</details>

`make-tree.sh` writes 200 MiB of random bytes under `sandbox/c7/p1`: logs, uploads, a fake `node_modules` and a hidden `.cache` that holds the most. It refuses to start unless 2 GB would still be free after it writes (set `C7_KEEP_FREE_GB` to change the 2).

## Steps

Run every command from the root of your repository.

| # | Do this | You should see |
|---|---|---|
| 1 | `df -h .` | one line for the disk this folder is on, with Size, Used, Avail and Use% |
| 2 | `bash challenges/challenge-7-resources/part-1-what-fills-the-disk/make-tree.sh` | `wrote 200 MB in 76 files under sandbox/c7/p1` |
| 3 | `cd sandbox/c7/p1 && du -sh *` | four names: `logs`, `node_modules`, `notes.txt`, `uploads`; no `.cache` |
| 4 | `ls -a` | `.cache` is there: `*` skipped it |
| 5 | `du -h -d 1 . \| sort -rh` | `200M .` first, then `103M ./.cache`, `52M ./logs`, `38M ./uploads`, `7.7M ./node_modules` |
| 6 | `find . -type f -exec du -h {} + \| sort -rn \| head -3` | three files of `900K`: the wrong answer |
| 7 | The same line with `sort -rh` in place of `sort -rn` | `60M` big-1.tgz, `40M` app.log, `30M` video.mp4 |
| 8 | `cd ../../..`, then fix TODO 1 and TODO 2 in `biggest.sh` | the four lines of steps 5 and 7 |
| 9 | `node --test challenges/challenge-7-resources/part-1-what-fills-the-disk/test.mjs` | `pass 5` |

On your own machine, the same walk works from your home folder: `du -sh ~/.npm ~/.cache` shows two hidden folders that often hold gigabytes. Read before you delete, and prefer the tool's own command: `npm cache verify` cleans the npm cache safely.

## Your script

`biggest.sh [FOLDER]` prints four lines, each a size, a tab and a path, the way `du` prints them. Lines 1 to 3 are the three biggest files under FOLDER, biggest first. Line 4 is the folder one level below FOLDER that holds the most space. The starter gives wrong answers on purpose: its three files are not the biggest, and its folder is not the one that holds the most. Compare it with steps 3 to 7.

<details><summary>Hint</summary>

TODO 1 sorts human sizes with `-n` (use `-h`), and TODO 2 uses `*` (it skips hidden folders such as `.cache`).

</details>

## What the test does

It runs `make-tree.sh`, then your script on `sandbox/c7/p1`, and compares your paths with the sizes `make-tree.sh` wrote. It checks five things: `make-tree.sh` refuses when too little space would be left, the tree is about 200 MiB, your script prints four lines, the three files are right and in order, and the folder is `.cache`.

## Where each number comes from

- `c7.p1.total_mb`: `du -sk sandbox/c7/p1`, in MiB (200).
- `c7.p1.biggest_file_mb`: the size `make-tree.sh` gives `big-1.tgz` (60).
- `c7.p1.top_folder_mb`: `du -sk sandbox/c7/p1/.cache`, in MiB (103 on the reference run).

## Runs on

WSL2, a Linux virtual machine, a Codespace and macOS. On macOS, `du -h` pads sizes with a space (` 52M`), and `df` adds inode columns; the answers are the same. Clean up with `bash toolkit/cleanup.sh 7`.
