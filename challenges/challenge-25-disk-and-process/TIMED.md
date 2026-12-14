# Challenge 25: timed version and scoring

This page is safe to read before your round. It says how the round is timed and scored, not what is wrong.

## The time box

20 minutes, from the moment `setup.sh` prints `Done` to the test run that passes. In the desktop lab `linux-interview-disk-and-process`, start a timer when the terminal opens.

| Minute | A good round is here |
|---|---|
| 0 to 2 | the symptom written down; `df`, `du` and a list of the shop's processes saved |
| 2 to 8 | the writer found, asked to stop, and the reason it does not stop proved |
| 8 to 12 | the writer stopped for good, the shop untouched |
| 12 to 17 | every byte of the full disk explained, and the space freed without a restart |
| 17 to 20 | the test, and the two-minute summary |

## The scoring table (100 points, pass mark 70)

| Area | Points | Full points | Half points | Scored by |
|---|---|---|---|---|
| Method in the first two minutes | 15 | both `df` and `du` read before any change; the processes listed | one of them read, then a delete | listener |
| Mission 1: the writer stopped for good | 15 | it stays gone, and so does what restarted it | none: the test passes or it does not | test |
| Signals | 10 | SIGTERM first; the reason it was ignored read from `/proc` or said aloud; SIGKILL only then, with a reason | SIGKILL first, with a reason | listener |
| Mission 2: the shop kept | 10 | the same PID at the end | none: the test passes or it does not | test |
| Mission 3: the space freed | 15 | the disk under a third full; the space `du` could not see explained and freed with the process running | none: the test passes or it does not | test |
| Mission 4: the orders kept | 15 | all 20, unchanged | none: the test passes or it does not | test |
| Talking and evidence | 10 | an expectation before most commands; each fix tied to one output | commands named, little evidence | listener |
| Time | 10 | all four in 20 minutes or less | 21 to 27 minutes | test |

A mission row is all or nothing. The test passes it and the row earns full points, or the test does not pass it and the row earns none. Half points belong to the three listener rows and to the time row. A lost order takes away the rows of missions 3 and 4. A restart of the machine takes away missions 2, 3 and 4: it empties the disk, orders included.

The test scores 65 of the 100 points: the four mission rows (55) and the time (10). A listener scores the other 35 from your recording or notes file: the method row (15), the signals row (10) and the talking and evidence row (10).

## What an interviewer watches for

- **df and du side by side.** They answer different questions. A candidate who reads both, and notices when they disagree, is already halfway there.
- **Who writes, not only what is big.** Deleting a growing file while its writer runs frees nothing for long.
- **Ask, then force, and say why.** `kill` sends SIGTERM, which a program may catch or ignore. A strong candidate checks whether it worked, reads why not, and only then uses SIGKILL.
- **Parents.** A process that comes back with a new PID was started again. The parent PID says by whom.
- **Data first.** Every delete is checked against what must not be lost. "Clean up /tmp" is not a plan when orders live there.
- **No restart as a fix.** A restart frees space and ends stubborn processes, and it throws away the evidence and, here, the orders. Say what it would cost before you choose anything like it.
- **A summary with numbers.** The use in percent before and after, the PIDs, the signal numbers, the bytes freed.

## Sitting it as a mock interview

A friend plays the interviewer with this table and the model answer, which your mentor has. They read the owner's message aloud, start the timer, and ask "what do you expect?" when you run a command without saying. At minute 18 they ask for the summary.
