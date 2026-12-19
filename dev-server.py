"""PutsPuts development server. Python standard library; fixed local port."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json
import os
import re
import sys
from tempfile import NamedTemporaryFile
from threading import Lock

ROOT = Path(__file__).resolve().parent
PORT = 7777
LAB_ORIGIN = f"http://localhost:{PORT}"
LAB_CATALOG = ROOT / "presets" / "lab-catalog.js"
LAB_HEADER = "// Preset snapshots prepared in MilkDrop Lab.\nwindow.PutsPutsLabCatalog = "
LAB_LOCK = Lock()


def valid_lab_snapshot(record):
    if not isinstance(record, dict):
        return False
    identity, name, preset = (record.get(key) for key in ("id", "name", "preset"))
    if not isinstance(identity, str) or not re.fullmatch(
        r"[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}", identity
    ):
        return False
    if not isinstance(name, str) or not name.strip() or len(name) > 100:
        return False
    if not isinstance(preset, dict) or preset.get("version") not in (1, 2):
        return False
    if not isinstance(preset.get("baseVals"), dict) or any(
        not isinstance(preset.get(key), str)
        for key in ("init_eqs_eel", "frame_eqs_eel", "pixel_eqs_eel", "warp", "comp")
    ):
        return False
    for key in ("shapes", "waves"):
        items = preset.get(key)
        eqs = ("init_eqs_eel", "frame_eqs_eel", "point_eqs_eel") if key == "waves" else ("init_eqs_eel", "frame_eqs_eel")
        if not isinstance(items, list) or len(items) != 4 or any(
            not isinstance(item, dict) or not isinstance(item.get("baseVals"), dict)
            or any(not isinstance(item.get(eq), str) for eq in eqs) for item in items
        ):
            return False
    return True


def stage_lab_snapshot(record):
    identity = record["id"]
    with LAB_LOCK:
        original = LAB_CATALOG.read_text(encoding="utf-8").strip()
        if not original.startswith(LAB_HEADER) or not original.endswith(";"):
            raise ValueError("Formato de catálogo inválido.")
        entries = json.loads(original[len(LAB_HEADER):-1])
        if not isinstance(entries, list) or not all(valid_lab_snapshot(entry) for entry in entries):
            raise ValueError("Catálogo Lab inválido.")
        snapshot = {key: record[key] for key in ("id", "name", "preset")}
        entries = [entry for entry in entries if entry["id"] != identity] + [snapshot]
        content = LAB_HEADER + json.dumps(entries, indent=2, allow_nan=False) + ";\n"
        temporary = None
        try:
            with NamedTemporaryFile(mode="w", encoding="utf-8", dir=LAB_CATALOG.parent, delete=False) as file:
                temporary = Path(file.name)
                file.write(content)
            temporary.replace(LAB_CATALOG)
        finally:
            if temporary:
                temporary.unlink(missing_ok=True)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def do_POST(self):
        if urlsplit(self.path).path != "/__lab__/publish":
            self.send_error(404)
            return
        if (self.headers.get("Origin") != LAB_ORIGIN
                or self.headers.get("Host") != f"localhost:{PORT}"):
            self.send_error(403)
            return
        if self.headers.get_content_type() != "application/json":
            self.send_error(415)
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self.send_error(400)
            return
        if not 0 < size <= 6_000_000:
            self.send_error(413)
            return
        try:
            record = json.loads(self.rfile.read(size))
        except ValueError:
            self.send_error(400)
            return
        if not valid_lab_snapshot(record):
            self.send_error(400)
            return
        try:
            stage_lab_snapshot(record)
        except (ValueError, OSError):
            self.send_error(500, "Could not write the Lab catalog")
            return
        self.send_response(204)
        self.end_headers()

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
