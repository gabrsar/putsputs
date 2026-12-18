"""PutsPuts development server. Python standard library; fixed local port."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json
import os
import re
import sys

ROOT = Path(__file__).resolve().parent
PORT = 7777

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def do_GET(self):
        path = unquote(urlsplit(self.path).path)
        if path == "/__putsputs_health__":
            data = json.dumps({"project": "putsputs", "root": str(ROOT), "pid": os.getpid(), "port": PORT}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        archive = re.fullmatch(r"/__milkdrop__/(catalog\.json|[1-9][0-9]*\.milk)", path)
        if archive:
            file = ROOT / ".dev" / "milkdrop" / archive.group(1)
            if not file.is_file():
                self.send_error(404)
                return
            data = file.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "application/json" if file.suffix == ".json" else "application/octet-stream")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        if any(part.startswith(".") for part in Path(path).parts if part not in ("/", "\\")):
            self.send_error(404)
            return
        # Match the published catalog; personal local music stays private.
        if path == "/tracks.local.js":
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        # Chrome seeks within local audio files using single byte ranges.
        request = self.headers.get("Range", "")
        match = re.fullmatch(r"bytes=(\d+)-(\d*)", request)
        if match and re.fullmatch(r"/assets/audio/[\w-]+\.(?:flac|mp3)", path):
            file = ROOT / path[1:]
            if not file.is_file():
                self.send_error(404)
                return
            with file.open("rb") as audio:
                size = os.fstat(audio.fileno()).st_size
                start = int(match[1])
                end = min(int(match[2] or size - 1), size - 1)
                if start > end:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{size}")
                    self.end_headers()
                    return
                self.send_response(206)
                self.send_header("Content-Type", "audio/mpeg" if file.suffix == ".mp3" else "audio/flac")
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
                remaining = end - start + 1
                self.send_header("Content-Length", str(remaining))
                self.end_headers()
                audio.seek(start)
                while remaining:
                    chunk = audio.read(min(65536, remaining))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    remaining -= len(chunk)
            return
        super().do_GET()

class DevServer(ThreadingHTTPServer):
    # A reload requests the scripts and gallery previews in one burst.
    request_queue_size = 128

if __name__ == "__main__":
    logs = ROOT / ".dev"
    logs.mkdir(exist_ok=True)
    sys.stdout = (logs / "server.log").open("a", encoding="utf-8", buffering=1)
    sys.stderr = (logs / "server-error.log").open("a", encoding="utf-8", buffering=1)
    # Binding is the final atomic duplicate guard. Never choose another port.
    with DevServer(("127.0.0.1", PORT), Handler) as server:
        print(f"PutsPuts: http://localhost:{PORT}/ | PID {os.getpid()} | {ROOT}", flush=True)
        server.serve_forever()
