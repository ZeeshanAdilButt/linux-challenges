// The bystander for challenge 15: another small server on another port. It must keep running.
// Usage: node lnx-c15-bystander.mjs PORT
import http from "node:http";

const port = Number(process.argv[2]);
http
  .createServer((req, res) => res.end("printer queue\n"))
  .listen(port, "127.0.0.1", () => console.log(`bystander listening on ${port}`));
