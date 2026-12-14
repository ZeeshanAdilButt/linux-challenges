# Challenge 24: timed version and scoring

This page is safe to read before your round. It says how the round is timed and scored, not what is wrong.

## The time box

30 minutes, from the moment `setup.sh` prints `Done` to the test run that passes. In the desktop lab `linux-interview-broken-box`, start a timer when the terminal opens. Most of the time in a good round goes on reading, not typing.

| Minute | A good round is here |
|---|---|
| 0 to 2 | the symptom written down in the owner's words; a baseline of read-only commands saved |
| 2 to 10 | the first fault proved and fixed, and the second found |
| 10 to 22 | the faults that hid behind the first ones found and fixed |
| 22 to 28 | the owner's own check run, by name: the page opens and a note saves |
| 28 to 30 | the two-minute summary |

## The scoring table (100 points, pass mark 70)

| Area | Points | Full points | Half points | Scored by |
|---|---|---|---|---|
| Method in the first two minutes | 15 | symptom in the owner's words, read-only checks of several layers before any change, output saved | some reading, then a change before the layer is known | listener |
| Mission 1: notes save at the machine level | 15 | the one cause removed, nothing else; every old note kept | none: the test passes or it does not | test |
| Mission 2: the service runs | 15 | the one wrong thing in the unit corrected, systemd told, service restarted; it runs as you | none: the test passes or it does not | test |
| Mission 3: a note saves | 15 | the smallest change to one file; nothing opened to every user | none: the test passes or it does not | test |
| Mission 4: the address opens | 10 | the one wrong line changed, no second line added | none: the test passes or it does not | test |
| Evidence | 10 | for each fault, one output from before the fix, quoted in the summary | evidence for two or three faults | listener |
| Talking | 10 | before each command, says what it should show; says when an output surprised them | commands named, expectations rare | listener |
| Time | 10 | all four fixed in 30 minutes or less | 31 to 40 minutes | test |

A mission row is all or nothing. The test passes it and the row earns full points, or the test does not pass it and the row earns none. Half points belong to the three listener rows and to the time row. A lost note takes away the rows of missions 1 and 3. Opening a file to every user (`chmod 777` or `666`), running the service as root, or restarting the machine takes away that mission's row, whatever else works.

The test scores 65 of the 100 points: the four mission rows (55) and the time (10). A listener scores the other 35 from your recording or notes file: the method row (15), the evidence row (10) and the talking row (10). The listener can be a mentor, a friend with this table, or you, honestly, the next day.

## What an interviewer watches for

- **A first move that changes nothing.** Restarting a service or the machine first is the most common way to lose the round. It changes the box before you know what was wrong, and it can throw away evidence and data.
- **Layers, not guesses.** "Notes do not save" can be a disk, a service, a file or the network. A strong candidate says which layer each command asks about.
- **Exit codes read aloud.** A status number says whether a program never started, or started and chose to stop. Saying which one sends you to the right next command.
- **Tests as the right user.** You are root, or you have sudo. The service is not. A candidate who checks what the service's user may do finds permission faults in a minute.
- **The smallest change.** One word, one owner, one line. Every wider change is a question the interviewer will ask.
- **Look again.** After each fix, the same check again, because one fault often hides the next.
- **A summary with numbers.** Each fault with the output that proved it, the change that fixed it, and one thing that would have caught it sooner.

## Sitting it as a mock interview

A friend plays the interviewer with this table and the model answer, which your mentor has. They read the owner's message aloud, start the timer, and say nothing else except "what do you expect?" when you run a command without saying. At minute 28 they ask for the summary. Score it together afterwards, row by row.
