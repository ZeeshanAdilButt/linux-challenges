# Challenge 7, part 3: memory and load

A teammate says the server is slow and "memory is 95% used". Another says "the load is 4, that is bad". Both may be wrong, and both are numbers you can read for yourself. In this part daftar-api holds 100 MB on purpose, you read what one process holds (RSS) and what the machine still has for new programs (available), and you read the load against the number of cores.

## The idea

`ps -o rss= -p PID` prints the **resident set size** of a process: the memory it holds in RAM right now, in KiB (ps(1)). `free -m` prints the machine's memory in MiB. Its `free` column is memory nobody uses at all, which is small on a healthy machine, because Linux keeps recently read files in RAM as the page cache. The `available` column estimates how much new programs could get without swapping, cache included (free(1), proc_meminfo(5)). That is the number to watch.

The **load average** is the number of processes running or waiting to run (and those in uninterruptible disk wait), averaged over 1, 5 and 15 minutes (proc_loadavg(5)). It means nothing until you compare it with the cores: `nproc` prints how many this process may use. A load of 4 on 4 cores is full; on 1 core, three wait.

`GET /alloc?mb=N` makes daftar-api hold N more MB, at most 256 in all, until it stops. `busy.mjs` keeps one or more cores busy and stops by itself.

## Steps

Run every command from the root of your repository. Steps 3, 6 and 10 need Linux.

| # | Do this | You should see |
|---|---|---|
| 1 | `PORT=3007 node daftar-api/server.mjs &` | `daftar-api 1.0.0 listening on 127.0.0.1:3007 (pid PID)` |
| 2 | `ps -o pid,rss,cmd -p PID` | RSS about 50000 to 60000 (KiB) |
| 3 | `free -m` | a `Mem:` line; note `free` and `available` |
| 4 | `curl -s 'localhost:3007/alloc?mb=100'` | `holding 100 MB` |
| 5 | `ps -o pid,rss,cmd -p PID` | RSS about 100000 KiB higher than in step 2 |
| 6 | `free -m` | `available` about 100 lower than in step 3 |
| 7 | `nproc`, then `uptime` | the number of cores, then three load averages |
| 8 | `node challenges/challenge-7-resources/part-3-memory-and-load/busy.mjs 180 &` | `busy.mjs PID keeps 1 core(s) busy for 180 s` |
| 9 | `top`, press `q` to quit | `node` at the top with about 100.0 in `%CPU` |
| 10 | after two minutes, `uptime` | the first load average close to 1 higher than in step 7; it is an average, so it climbs slowly |
| 11 | Fill in TODO 1 to 3 in `resources.sh`, then `bash challenges/challenge-7-resources/part-3-memory-and-load/resources.sh PID` | five lines: `rss_mb=`, `available_mb=`, `load1=`, `cores=`, `per_core=` |
| 12 | `node --test challenges/challenge-7-resources/part-3-memory-and-load/test.mjs` | `pass 4` on Linux; on macOS `pass 3` and `skipped 1` |
| 13 | `kill PID` with daftar-api's PID | the job ends (exit status 143) |

On macOS, `free`, `/proc` and `nproc` do not exist. Use `sysctl -n hw.ncpu` for the cores and `sysctl -n vm.loadavg` for the load; `ps` there takes `command` instead of `cmd`.

## Your script

`resources.sh PID` prints five lines, each `NAME=VALUE`: `rss_mb` (the RSS of PID in MB), `available_mb` (the available column, Linux, or `unknown` on macOS), `load1` (the 1-minute load), `cores` and `per_core` (load1 divided by cores, two decimals). The starter prints five lines, but the numbers are wrong: `rss_mb` is empty, `available_mb` is far too small, and `load1` and `cores` never change when the machine does. Compare each line with steps 2 to 7.

<details><summary>Hint</summary>

`rss_mb` is never read from `ps`. `available_mb` reads the `free` column of `free -m` (column 4) instead of `available` (column 7). `load1` and `cores` are fixed numbers: read them from `/proc/loadavg` and `nproc`.

</details>

## What the test does

It starts its own daftar-api on a free port, asks it to hold 100 MB, runs your script with its PID, and reads the same numbers itself at the same moment. It checks four things: the server holds 100 MB; `rss_mb` matches `ps` within 5 MB or 5%; on Linux, `available_mb` matches MemAvailable and is not MemFree; and `load1`, `cores` and `per_core` match the machine. Then it stops its server by its PID.

## Where each number comes from

- `c7.p3.rss_mb`: `ps -o rss= -p PID` while the server holds 100 MB, divided by 1024 (159 on the reference run on macOS).
- `c7.p3.available_mb` and `c7.p3.free_mb`: MemAvailable and MemFree from `/proc/meminfo`, in MiB (Linux only).
- `c7.p3.load1_avg`: the 1-minute load at the moment of the test.
- `c7.p3.cores_count`: the cores this process may use.

## Runs on

WSL2, a Linux virtual machine and a Codespace. On macOS, three of the four tests run and the available-memory test skips. In WSL2, the memory you see is WSL's share of Windows memory, by default half of it (chapter 11.3). Clean up with `bash toolkit/cleanup.sh 7`.
