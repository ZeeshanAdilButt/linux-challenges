// lnx-c3-stray: a forgotten server that still holds a port, like an npm start you left behind.
// Challenge 3, part 1. start-stray.sh starts it; you find it by its port and stop it.
// Usage: node lnx-c3-stray.mjs PORT
import http from "node:http";

const port = Number(process.argv[2] ?? 3003);
const server = http.createServer((req, res) => res.end("lnx-c3-stray is still here\n"));
server.listen(port, "127.0.0.1", () => {
  process.stdout.write(`lnx-c3-stray listening on 127.0.0.1:${port}\n`);
});

// A safety net: a stray you forget about ends by itself after one hour, with exit code 0.
setTimeout(() => process.exit(0), 60 * 60 * 1000).unref();
