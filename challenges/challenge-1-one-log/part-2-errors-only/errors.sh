#!/usr/bin/env bash
# Challenge 1, part 2: errors only.
#
# busy-night.mjs prints one line per request on standard output (stream 1),
# and one line per lost note on standard error (stream 2):
#   cannot write note: ENOSPC sandbox/data/notes.log
# Each answer below runs it once, as node "$APP", and sends the two streams where the
# question asks. Use "$APP" and "$OUT", never fixed names: the test runs other nights too.
#
# Try one answer from this folder:
#   ./errors.sh p1
# Check all five, from the root of your repository:
#   node --test challenges/challenge-1-one-log/part-2-errors-only/test.mjs

# The app next to this part, and sandbox/c1 at the root of your repository.
here="$(cd "$(dirname "$0")" && pwd)"
APP="${APP:-$here/../busy-night.mjs}"
OUT="${OUT:-$here/../../../sandbox/c1}"
mkdir -p "$OUT"

# 1. Save only the error lines in "$OUT/errors.txt". Nothing at all may reach the screen.
#    This one is written, but it saves the wrong stream. Run it, then look inside the file.
p1() {
  node "$APP" > "$OUT/errors.txt"
}

# 2. Save both kinds of lines, in the order they happened, in "$OUT/all.txt".
#    Nothing may reach the screen. This one is written too, and it is wrong: run it and look.
p2() {
  node "$APP" 2>&1 > "$OUT/all.txt"
}

# 3. Count the error lines by error code (the 4th word, such as ENOSPC). Print count and code,
#    most first. The request lines must not reach the screen or the count.
p3() {
  echo "TODO: p3"
}

# 4. Keep a copy of the error lines in "$OUT/errors-copy.txt" and, in the same pipeline,
#    print how many there are.
p4() {
  echo "TODO: p4"
}

# 5. Run the app with nothing on the screen, then print its exit status, one number.
p5() {
  echo "TODO: p5"
}

# Run the answer named on the command line, for example: ./errors.sh p3
"$@"
