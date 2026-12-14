# Challenge 4, part 2: failure cases

Strict mode stops a script at a failed command, but it does not tell the reader what went wrong, and it does not clean up. A backup that half wrote an archive and then stopped leaves a file that looks like a backup. This part runs your `backup.sh` from part 1 in six cases that go wrong in real life, and checks that each one fails loudly: a non-zero exit code, a message that names the folder, nothing on stdout, and no archive left behind.

## The idea

Check what you can before you start, and clean up what you could not check. Before the archive, the script checks its arguments and its folders with `[[ ]]` and stops with a message on stderr. During the archive, `trap '...' EXIT` removes a half-written file whenever the script ends. Two exit codes carry meaning: 2 means "you called me wrong" and prints a usage line; 1 means "I was called right, and something failed".

You edit the same file as in part 1: `challenges/challenge-4-backup-script/part-1-the-script/backup.sh`. This folder holds only the test.

## The six cases

| # | Case | What backup.sh must do |
|---|---|---|
| 1 | no arguments, or only one | print a line starting `usage:` on stderr and exit 2 |
| 2 | SOURCE does not exist | exit non-zero, name SOURCE on stderr, write no archive |
| 3 | DEST is not writable | exit non-zero, name DEST on stderr, write no archive |
| 4 | SOURCE has a space in its name (`my notes`) | work: exit 0 and an archive called `backup-my notes-<date>-<time>.tar.gz` |
| 5 | SOURCE is an empty folder | exit non-zero, name SOURCE on stderr: an empty backup usually means the wrong folder |
| 6 | tar fails in the middle of the pipeline, because a file in SOURCE cannot be read | exit non-zero, say so on stderr, and leave no `.tar.gz` and no half-written file in DEST |

Case 4 is in the list because it is the most common way a script that "works" breaks: an unquoted variable splits the name into two words.

## How to write the checks

These lines are the pattern. Put the argument check first, then the folder checks, then the archive.

```bash
usage() {
  echo "usage: backup.sh SOURCE DEST" >&2
}

fail() {
  echo "backup.sh: $1" >&2
  exit 1
}

if [[ $# -ne 2 ]]; then
  usage
  exit 2
fi

[[ -d "$src" ]] || fail "source folder not found: $src"
```

Write the same kind of line for an empty source (hint: `find "$src" -mindepth 1 -print -quit` prints the first thing inside a folder, or nothing), a missing DEST and a DEST you cannot write (`[[ -w "$dest" ]]`). For case 6, write the archive to `"$archive.partial"` first, remove it in a trap, and rename it only when the pipeline worked:

```bash
partial="$archive.partial"
trap 'rm -f -- "$partial"' EXIT
if ! tar -cf - -C "$(dirname "$src_abs")" "$(basename "$src_abs")" | gzip > "$partial"; then
  fail "tar or gzip failed, no archive written: $archive"
fi
mv -- "$partial" "$archive"
```

`pipefail` is what lets the `if` see tar's failure. Without it, the pipeline's status is gzip's, which is 0.

## Steps

Run every command from the root of your repository.

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-4-backup-script/part-2-failure-cases/test.mjs` | some cases fail, each with a message that names what to add |
| 2 | Add the checks and the trap to `part-1-the-script/backup.sh` | |
| 3 | `b="$PWD/challenges/challenge-4-backup-script/part-1-the-script/backup.sh"; cd sandbox/c4` | |
| 4 | `"$b" notes; echo "exit code: $?"` | `usage: backup.sh SOURCE DEST`, then `exit code: 2` |
| 5 | `"$b" notes-old backups; echo "exit code: $?"` | `backup.sh: source folder not found: notes-old`, then `exit code: 1` |
| 6 | `mkdir empty && "$b" empty backups; echo "exit code: $?"` | `backup.sh: source folder is empty, nothing to back up: empty`, then `exit code: 1` |
| 7 | `cd ../.. && node --test challenges/challenge-4-backup-script/part-2-failure-cases/test.mjs` | `pass 6`, and `skipped 1` if ShellCheck is not installed |
| 8 | `node --test challenges/challenge-4-backup-script/part-1-the-script/test.mjs` | still `pass 5` |
| 9 | `shellcheck challenges/challenge-4-backup-script/part-1-the-script/backup.sh` | no output (Ubuntu: `sudo apt install shellcheck` first) |

## What the test checks

Each failure case runs `backup.sh` from inside its own folder under `sandbox/c4/p2`, so an archive written in the wrong place is found too. For cases 1, 2, 3, 5 and 6: the exit code is not 0 (case 1: exactly 2), stdout is empty, stderr is not empty and names the folder (cases 2, 3 and 5), and no file with `.tar.gz` in its name is left anywhere in the case folder. Case 4 checks exit 0, the archive name with the space, and that the archive holds `my notes/todo.txt`. The last test runs `shellcheck` on your script if it is installed, and skips with a message if it is not.

Cases 3 and 6 make a folder or a file unreadable with `chmod`. If you run the tests as root, root may read and write anything, so those two cases skip with a message. Run them as your own user.

## Where each number comes from

`c4.p2.<case>_exit_code` is the exit code `backup.sh` returned in that case, from Node's `spawnSync`: `no_args`, `source_missing`, `dest_readonly`, `spaces`, `empty_source` and `tar_fails`.

## Runs on

WSL2, a Linux virtual machine, a Codespace and macOS. On macOS, ShellCheck is usually not installed, so its test skips; paste your script into https://www.shellcheck.net instead. bsdtar on macOS and GNU tar on Ubuntu print different words when a file cannot be read, and tar's own exit code may differ; the test only checks that the exit code of backup.sh is not 0.
