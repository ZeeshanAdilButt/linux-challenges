# linux-challenges

The hands-on part of the course Linux in Practice, by Zeeshan Adil. Each challenge is a folder of small parts. Each part has a README that says why it matters, the idea in plain words and the exact steps, the files you change, and a test that tells you when the part is done.

## Start

1. Use this template to make your own repository, then clone it into your Linux home folder (chapter 2.7):
   `git clone https://github.com/<you>/linux-challenges.git ~/linux-challenges`
2. `cd ~/linux-challenges && node toolkit/check-setup.mjs`
3. Read `SAFETY.md`.
4. Run a part's test: `node --test challenges/challenge-0-setup/part-1-check-your-toolkit/test.mjs`

## Layout

| Folder | What it holds |
|---|---|
| `toolkit/` | the setup check, small helpers the tests use, `cleanup.sh` |
| `daftar-api/` | the small app the course moves onto Linux (Node.js 24, no dependencies) |
| `challenges/` | one folder per challenge, one folder per part |
| `sandbox/` | everything the challenges write; never committed |
| `facts.json` | numbers measured on your machine, written by the check and the tests |

Nothing here needs `npm install`. Every script uses only Node.js and the tools that come with Ubuntu.
