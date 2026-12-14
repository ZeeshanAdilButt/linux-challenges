# Challenge 0, part 1: check your toolkit

Most failed challenges do not fail because of a Linux idea. Node.js is too old, Git is missing, or the disk is nearly full. You lose an hour and think the challenge is broken. This part finds those problems in two minutes, before they cost you anything.

## The idea

`toolkit/check-setup.mjs` looks at your machine and prints one line per check. The first word tells you what to do: `ok` is fine, `warn` means the course works but a later module may need more, and `FAIL` means stop and fix it now. It also saves a few numbers in `facts.json`, so the test can check what really happened on your machine and not on someone else's.

You run the test first, on purpose. It fails, and its message names the next thing to do. Every part of every challenge works this way: run the test, read the failure, do what it says, run the test again.

## Steps

Run every command from the root of your repository: `cd ~/linux-challenges` first (in a Codespace, `/workspaces/linux-challenges`).

| # | Do this | You should see |
|---|---|---|
| 1 | `node --test challenges/challenge-0-setup/part-1-check-your-toolkit/test.mjs` | `fail 4`, and the first message says `No facts from the check yet. Run: node toolkit/check-setup.mjs` |
| 2 | `node toolkit/check-setup.mjs` | lines that start with `ok` or `warn`, then `All hard checks passed.` |
| 3 | `cat facts.json` | `c0.p1.environment_name`, `c0.p1.disk_free_gb` and others, with your values |
| 4 | `node --test challenges/challenge-0-setup/part-1-check-your-toolkit/test.mjs` | `pass 4`, `fail 0` |

If step 2 prints a `FAIL` line, fix it first. Its hint says what to do, and chapter 2.2 has the fix for each one.

## What the test checks

| Test | Passes when |
|---|---|
| `the toolkit check has run on this machine` | `facts.json` has `c0.p1.environment_name` |
| `no hard check failed` | `c0.p1.fail_count` is 0 |
| `the environment is one the course supports` | the environment is `wsl2`, `linux`, `codespace` or `macos` |
| `at least 2 GB of disk is free` | `c0.p1.disk_free_gb` is 2 or more |

## Where each number comes from

| Fact | From |
|---|---|
| `c0.p1.environment_name` | `/proc/version` (WSL2), the `CODESPACES` variable, or the operating system name |
| `c0.p1.distribution_name` | `PRETTY_NAME` in `/etc/os-release` (Linux only) |
| `c0.p1.node_major` | the version of Node.js that ran the check |
| `c0.p1.disk_free_gb` | the fourth column of `df -Pk` for this folder |
| `c0.p1.memory_gb` | the memory this system sees (in WSL2, the share Windows gives it) |
| `c0.p1.fail_count` | the number of `FAIL` lines |

In WSL2 the free disk can look very large. The Linux disk is a file on drive C that may grow to 1 TB by default, so `df` counts what that file may still grow to. Check the free space of drive C in Windows too.

## Runs on

WSL2, a Linux virtual machine, a Codespace and macOS. On macOS the check warns that modules 8 to 17 need Linux, and it skips the Linux-only lines (distribution, systemd, cgroup version, sudo).
