# Challenge 7, part 2: deleted but still open

The disk is full, so you delete a 3 GB log. `df` still says 100%. You delete more, and nothing changes. This happens on real servers every week: a program still has the deleted file open, so the kernel keeps its blocks until the program closes it. This part makes it happen on purpose, with a 100 MB file, and you find the program and get the space back.

## The idea

A file name in a folder is only a link to the file's data. `rm` removes the link. If the name was the last link but a process still has the file open, the file stays until the last open descriptor is closed (unlink(2)). `du` adds up the files it can find by name, so it stops counting the file at once. `df` asks the file system how many blocks are used, so it still counts them. When `df` says full and `du` says small, look for a deleted file that is still open.

`lsof +L1` lists open files whose link count is below 1, that is, files with no name left (lsof(8)). On Linux, each `/proc/PID/fd/N` is a link to an open file, and its target ends in ` (deleted)` when the file has no name left. The space comes back when the process closes the file or ends. For a real service you restart it, or ask it to reopen its logs. Here you end the holder by its PID.

`start-holder.sh` starts `lnx-c7-holder.mjs`, which writes 100 MB into `sandbox/c7/p2/app.log` and keeps it open. It ends by itself after one hour, as a safety net.

## Steps

Run every command from the root of your repository.

| # | Do this | You should see |
|---|---|---|
| 1 | `bash challenges/challenge-7-resources/part-2-deleted-but-open/start-holder.sh` | `A holder now keeps sandbox/c7/p2/app.log open (100 MB). Delete the file, then find where the space went.` |
| 2 | `ls -l sandbox/c7/p2` | `app.log` with `104857600` bytes |
| 3 | `df -k sandbox/c7` | write down the Available number |
| 4 | `rm sandbox/c7/p2/app.log` | nothing |
| 5 | `du -sh sandbox/c7/p2` | a few KB: `du` no longer counts the file |
| 6 | `df -k sandbox/c7` | Available is about the same as in step 3: the 100 MB is still used |
| 7 | `lsof -nP +L1 \| grep sandbox/c7` | one line for `node`, `SIZE/OFF` 104857600, `NLINK` 0, and on Linux `(deleted)` after the name |
| 7, Linux without lsof | `ls -l /proc/PID/fd`, with the PID from `cat sandbox/c7/p2/holder.pid` | `... -> .../sandbox/c7/p2/app.log (deleted)` |
| 8 | Fill in the TODO in `who-holds-it.sh` | the same answer as one line: `PID SIZE PATH` |
| 9 | `node --test challenges/challenge-7-resources/part-2-deleted-but-open/test.mjs` | `pass 4` |
| 10 | Run step 1 and step 4 again, then `kill PID` with the PID from step 7 | nothing |
| 11 | `df -k sandbox/c7` | Available is about 100 MB (102400 KB) higher than in step 6 |

Other programs on your machine write to the same disk, so the numbers in steps 3, 6 and 11 move a little by themselves. Look for the 100 MB jump.

## Your script

`who-holds-it.sh [FOLDER]` prints one line for each open file under FOLDER that has been deleted: the PID, the size in bytes and the path. It prints nothing when there is none. It only reports; it never stops anything, because on a real machine many programs hold deleted files on purpose, and the PID you stop must be one you have read.

## What the test does

It starts its own holder, deletes `app.log`, and checks four things: the holder wrote 100 MB; `du` no longer counts the file, but the holder still has it open; your script prints the holder's PID, 104857600 and the path; and when the test ends the holder by its PID, nothing holds a deleted file any more. On Linux it also checks that `df` shows at least 50 MB more free space. If a test fails, the test stops its holder by its PID.

## Where each number comes from

- `c7.p2.held_mb`: the size on your script's line, in MiB (100).
- `c7.p2.freed_mb`: the Available column of `df -Pk` after the holder ended, minus before, in MiB (100 on the reference run). On macOS it is saved but not checked, because other programs move it.

## Runs on

WSL2, a Linux virtual machine, a Codespace and macOS. On macOS, `lsof +L1` shows the name without `(deleted)`, and there is no `/proc`. If `lsof` is missing on Ubuntu, the `/proc` way works without it. Clean up with `bash toolkit/cleanup.sh 7`.
