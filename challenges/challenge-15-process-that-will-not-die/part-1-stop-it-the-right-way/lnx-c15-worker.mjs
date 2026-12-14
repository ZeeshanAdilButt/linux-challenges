// The stubborn worker for challenge 15. It holds a port, and it catches SIGTERM and carries on.
// Each SIGTERM it gets is written to worker.log, so the test can see that you asked first.
// Usage: node lnx-c15-worker.mjs PORT LOG_FILE
import fs from "node:fs";
import http from "node:http";

const port = Number(process.argv[2]);
const log = process.argv[3];
const note = (line) => fs.appendFileSync(log, `${new Date().toISOString()} pid ${process.pid} ${line}\n`);

process.on("SIGTERM", () => note("ignored SIGTERM"));

http
  .createServer((req, res) => res.end("orders worker\n"))
  .listen(port, "127.0.0.1", () => note(`listening on ${port}`));
