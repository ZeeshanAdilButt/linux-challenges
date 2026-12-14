# Challenge 26: timed version and scoring

This page is safe to read before your round. It says how the round is timed and scored, not what is wrong.

## The time box

20 minutes, from the moment `setup.sh` prints `Done` to the test run that passes. In the desktop lab `linux-interview-service-and-permissions`, start a timer when the terminal opens.

| Minute | A good round is here |
|---|---|
| 0 to 2 | the status line and the journal read; the exit status named and what it points at said aloud |
| 2 to 7 | the service running as its own account |
| 7 to 15 | the difference between an old report and a new one found, and its cause in the service proved |
| 15 to 18 | the cause fixed, then the files it already wrote; checked as a team member and as an outsider |
| 18 to 20 | the test, and the two-minute summary |

## The scoring table (100 points, pass mark 70)

| Area | Points | Full points | Half points | Scored by |
|---|---|---|---|---|
| Reading the failure | 15 | the status and journal read first; the exit code named and its meaning said | read, but a file edited before the code was understood | listener |
| Mission 1: the service runs | 20 | one line of the unit corrected, systemd told, restarted; it runs as its own account | none: the test passes or it does not | test |
| Missions 2 and 3: the cause | 20 | the cause found in how the service makes files, fixed in its unit, and proved in the running process | none: the test passes or it does not | test |
| Mission 4: nothing opened | 15 | the files fixed with the smallest change; the folder's group and setgid bit kept | none: the test passes or it does not | test |
| Talking and evidence | 20 | an expectation before most commands; each fix tied to one output; checked as a team member and as an outsider | commands named, little evidence | listener |
| Time | 10 | all four in 20 minutes or less | 21 to 27 minutes | test |

A mission row is all or nothing. The test passes it and the row earns full points, or the test does not pass it and the row earns none. Half points belong to the two listener rows and to the time row. A new account made to silence the error, a service run as root, or a mode that opens the reports to every user takes away that row, whatever else works.

The test scores 65 of the 100 points: the four mission rows (55) and the time (10). A listener scores the other 35 from your recording or notes file: the reading row (15) and the talking and evidence row (20).

## What an interviewer watches for

- **The number first.** A status from 200 up is systemd's own and names a step before the program ran. Reading it saves the time of reading the program.
- **The machine's accounts.** `getent passwd` and `getent group` answer in a second what a long look at a unit file may not.
- **No new account, no root.** Each makes the error go away and leaves the service with the wrong rights.
- **Old against new.** When some files work and some do not, the difference between them is the clue. Compare before you change.
- **Where a mode comes from.** A new file gets its mode from the program and the umask of the process that makes it, and its group from the folder when the folder is setgid.
- **Cause, then damage.** Fixing today's file fixes today. Fixing what makes the files fixes tomorrow. A strong candidate does both, in that order.
- **Checked from both sides.** As a member of the team, it reads. As someone outside, it does not.

## Sitting it as a mock interview

A friend plays the interviewer with this table and the model answer, which your mentor has. They read the team's message aloud, start the timer, and ask "what do you expect?" when you run a command without saying. At minute 18 they ask for the summary, and then "why not chmod 777 on the folder?".
