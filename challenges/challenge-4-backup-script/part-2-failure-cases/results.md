# Recorded run: challenge 4, part 2

Recorded on macOS 26.6 with bash 3.2.57, bsdtar 3.5.3 and Node.js 26.4.0 on 2026-11-15, with the reference `backup.sh` in `part-1-the-script`, from `sandbox/c4` after part 1. The folder above `sandbox/c4` is shown as `/home/amina/linux-challenges`. On Ubuntu, GNU tar prints `tar: notes/locked.txt: Cannot open: Permission denied` and `tar: Exiting with failure status due to previous errors` instead of the two bsdtar lines (to be recorded on Ubuntu 24.04); the line from backup.sh and the exit code 1 are the same.

| Command | Output | Note |
|---|---|---|
| `"$b" notes; echo "exit code: $?"` | `usage: backup.sh SOURCE DEST` / `  makes DEST/backup-<name of SOURCE>-<date>-<time>.tar.gz` / `exit code: 2` | case 1: wrong usage is exit 2 |
| `"$b" notes-old backups; echo "exit code: $?"` | `backup.sh: source folder not found: notes-old` / `exit code: 1` | case 2 |
| `mkdir 'my notes' && printf 'a space\n' > 'my notes/todo.txt'` | (nothing) | |
| `"$b" 'my notes' backups; echo "exit code: $?"` | `/home/amina/linux-challenges/sandbox/c4/backups/backup-my notes-20261115-195419.tar.gz` / `exit code: 0` | case 4: the space stays in one word |
| `mkdir empty` then `"$b" empty backups; echo "exit code: $?"` | `backup.sh: source folder is empty, nothing to back up: empty` / `exit code: 1` | case 5 |
| `chmod 555 backups` then `"$b" notes backups; echo "exit code: $?"` | `backup.sh: cannot write to destination folder: backups` / `exit code: 1` | case 3; `chmod 755 backups` puts it back |
| `printf 'secret\n' > notes/locked.txt && chmod 000 notes/locked.txt` | (nothing) | a file tar cannot read |
| `"$b" notes backups; echo "exit code: $?"` | ``tar: Can't open `locked.txt': Permission denied`` / `tar: Error exit delayed from previous errors.` / `backup.sh: tar or gzip failed, no archive written: /home/amina/linux-challenges/sandbox/c4/backups/backup-notes-20261115-195419.tar.gz` / `exit code: 1` | case 6: pipefail let the `if` see tar fail; the trap removed the partial file |
| `chmod 644 notes/locked.txt` then `ls backups` | `backup-my notes-20261115-195419.tar.gz` / `backup-notes-20261115-195419.tar.gz` | no new archive from the failed run |
| `node --test challenges/challenge-4-backup-script/part-2-failure-cases/test.mjs` | `✔ 1. no arguments: print a usage message and exit 2` ... `✔ 6. tar fails in the middle of the pipeline (a file it cannot read)` / `﹣ ShellCheck finds nothing to warn about # shellcheck is not installed. ...` / `ℹ pass 6` / `ℹ fail 0` / `ℹ skipped 1` | ShellCheck is not installed on this Mac |

With only the part 1 changes, the same test printed `ℹ pass 3` / `ℹ fail 3`: cases 1, 5 and 6 failed. Case 6 failed because a half-written `.tar.gz` was left in DEST, which is what the trap is for.

The ShellCheck step was not run (no ShellCheck on this Mac). To be recorded on Ubuntu 24.04 with `sudo apt install shellcheck`.

Facts written by the test: `c4.p2.no_args_exit_code = 2`, `c4.p2.source_missing_exit_code = 1`, `c4.p2.dest_readonly_exit_code = 1`, `c4.p2.spaces_exit_code = 0`, `c4.p2.empty_source_exit_code = 1`, `c4.p2.tar_fails_exit_code = 1`.
