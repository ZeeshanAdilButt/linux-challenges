#!/usr/bin/env python3
# notes: a tiny notes service for the interview lab. It reads PORT, HOST and DATA_DIR.
import json, os, socket
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("PORT", "8080"))
HOST = os.environ.get("HOST", "127.0.0.1")
DATA_DIR = os.environ.get("DATA_DIR", "/srv/notes/data")
LOG = os.path.join(DATA_DIR, "notes.log")

class Handler(BaseHTTPRequestHandler):
    def reply(self, code, text):
        body = (text + "\n").encode()
        self.send_response(code)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            return self.reply(200, "ok")
        if self.path == "/":
            return self.reply(200, json.dumps({"app": "notes", "version": "1.0.0", "host": socket.gethostname(), "pid": os.getpid()}))
        self.reply(404, "not found")

    def do_POST(self):
        if self.path != "/note":
            return self.reply(404, "not found")
        size = int(self.headers.get("Content-Length") or 0)
        text = self.rfile.read(size).decode("utf-8", "replace").strip().replace("\n", " ") or "(empty)"
        try:
            with open(LOG, "a", encoding="utf-8") as f:
                f.write(text + "\n")
        except OSError as e:
            print(f"POST /note failed: {e}", flush=True)
            return self.reply(500, f"could not save the note: {e.strerror}")
        self.reply(201, "saved")

    def log_message(self, fmt, *args):
        print(f"{self.command} {self.path} {args[1] if len(args) > 1 else ''}", flush=True)

if __name__ == "__main__":
    print(f"notes 1.0.0 listening on {HOST}:{PORT}, data in {DATA_DIR}", flush=True)
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
