"""PutsPuts development server. Python standard library; fixed local port."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json
import math
import os
import re
import select
import sys
from tempfile import NamedTemporaryFile
from threading import Condition, Lock
from time import monotonic

ROOT = Path(__file__).resolve().parent
PORT = 7777
LAB_ORIGIN = f"http://localhost:{PORT}"
LAB_CATALOG = ROOT / "presets" / "lab-catalog.js"
LAB_HEADER = "// Preset snapshots prepared in MilkDrop Lab.\nwindow.PutsPutsLabCatalog = "
LAB_LOCK = Lock()


ASAS_STATE = ROOT / ".dev" / "asas-de-luz.json"
ASAS_BACKUP = ROOT / ".dev" / "asas-de-luz.backup.json"
ASAS_DEFAULTS = ROOT / "asas-defaults.js"
ASAS_DETAILS = ROOT / "preset-details.js"
ASAS_LOCK = Lock()


def asas_fields():
    source = ASAS_DETAILS.read_text(encoding="utf-8")
    fields = {}
    for key in ("file:presets/asas-de-luz.js", "asas:common"):
        block = source.partition("define('" + key + "',[")[2].partition("\n ]);")[0]
        if not block:
            raise ValueError("Controles de Asas de Luz ausentes.")
        for line in block.splitlines():
            if not line.strip():
                continue
            row = json.loads(line.strip().removesuffix(","))
            if row[0] in fields:
                raise ValueError("Controle duplicado.")
            fields[row[0]] = row
    return fields


def valid_asas_values(values):
    fields = asas_fields()
    # Profiles saved before the additional silk controls use their factory values.
    if not isinstance(values, dict):
        return False
    names = set(values) - {"modulations"}
    legacy = {name for name in fields if not name.startswith("silk")}
    if names != set(fields) and names != legacy:
        return False
    for name, v in values.items():
        if name == "modulations":
            if not isinstance(v, dict):
                return False
            for control, modulation in v.items():
                if (control not in fields or not isinstance(modulation, dict)
                        or set(modulation) != {"mode", "amplitude", "period", "phase"}
                        or modulation["mode"] not in ("sin", "cos", "iTime", "triangle", "saw", "square")):
                    return False
                for key, low, high in (("amplitude", -10000000, 10000000),
                                       ("period", 0.05, 100000), ("phase", -180, 180)):
                    number = modulation[key]
                    if type(number) not in (int, float) or not low <= number <= high or not math.isfinite(number):
                        return False
            continue
        row = fields[name]
        if (type(v) not in (int, float) or not row[10] <= v <= row[11]
                or not math.isfinite(v) or (row[4] == 1 and not float(v).is_integer())):
            return False
    return True


def atomic_write(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = None
    try:
        with NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as file:
            temporary = Path(file.name)
            file.write(content)
            file.flush()
            os.fsync(file.fileno())
        temporary.replace(path)
    finally:
        if temporary:
            temporary.unlink(missing_ok=True)


def read_asas_state():
    # The tracked file is authoritative even after a checkout or a rollback.
    state = {"revision": 0, "gabriel": None}
    if ASAS_STATE.exists():
        state.update(json.loads(ASAS_STATE.read_text(encoding="utf-8")))
    script = ASAS_DEFAULTS.read_text(encoding="utf-8").strip()
    prefix = "globalThis.PutsAsasDefaults = "
    if not script.startswith(prefix) or not script.endswith(";"):
        raise ValueError("Formato de referência inválido.")
    state["putsputs"] = json.loads(script[len(prefix):-1])
    return state


def write_asas_action(request):
    if not isinstance(request, dict) or type(request.get("revision")) is not int:
        raise ValueError("Revisão inválida.")
    action = request.get("action")
    keys = {"action", "revision", "values"} if action == "save" else {"action", "revision"}
    if action not in ("save", "promote", "factory") or set(request) != keys:
        raise ValueError("Ação inválida.")
    if action == "save" and not valid_asas_values(request["values"]):
        raise ValueError("Valores inválidos.")
    with ASAS_LOCK:
        state = read_asas_state()
        if request["revision"] != state["revision"]:
            raise RuntimeError("Revisão em conflito.")
        if action == "save":
            if state["gabriel"] is not None:
                atomic_write(ASAS_BACKUP, json.dumps(state["gabriel"], allow_nan=False) + "\n")
            state["gabriel"] = request["values"]
        else:
            if action == "promote" and not valid_asas_values(state["gabriel"]):
                raise ValueError("Nenhum valor Gabriel salvo.")
            state["putsputs"] = state["gabriel"] if action == "promote" else None
            atomic_write(ASAS_DEFAULTS, "globalThis.PutsAsasDefaults = "
                              + json.dumps(state["putsputs"], allow_nan=False, ensure_ascii=True) + ";\n")
        state["revision"] += 1
        atomic_write(ASAS_STATE, json.dumps(state, allow_nan=False) + "\n")
        return state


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


# Share the source choice between profiles. Playback history and audio stay in Chrome.
AUDIO_SELECTION = ROOT / ".dev" / "last-audio.json"
SELECTION_LOCK = Lock()
AUTOMATED_SELECTION = None


def audio_selection(request):
    global AUTOMATED_SELECTION
    if not isinstance(request, dict) or set(request) - {"automated", "source"}:
        raise ValueError
    automated = request.get("automated") is True
    with SELECTION_LOCK:
        if "source" not in request:
            if automated:
                return AUTOMATED_SELECTION
            try:
                return json.loads(AUDIO_SELECTION.read_text(encoding="utf-8"))
            except (FileNotFoundError, ValueError):
                return None
        source = request["source"]
        if source is not None:
            source = normalize_audio_selection(source)
        if automated:
            AUTOMATED_SELECTION = source
        elif source is None:
            AUDIO_SELECTION.unlink(missing_ok=True)
        else:
            atomic_write(AUDIO_SELECTION, json.dumps(source, ensure_ascii=True) + "\n")
        return source


def normalize_audio_selection(source):
    if not isinstance(source, dict):
        raise ValueError
    kind = source.get("kind")
    choice = {"kind": kind}
    if kind in ("mic", "system", "synthetic", "suggested"):
        return choice
    if kind == "example":
        key = source.get("key")
        if isinstance(key, str) and re.fullmatch(r"[\w-]{1,120}", key):
            return {**choice, "key": key}
    if kind == "ambient":
        layers = source.get("layers")
        if (isinstance(layers, list) and 0 < len(layers) <= 32
                and all(isinstance(key, str) and re.fullmatch(r"[\w-]{1,120}", key) for key in layers)):
            return {**choice, "layers": list(dict.fromkeys(layers))}
    if kind == "file":
        name = source.get("name")
        if isinstance(name, str) and 0 < len(name) <= 255 and "/" not in name:
            return {**choice, "name": name}
    if kind == "radio" and isinstance(source.get("station"), dict):
        station = source["station"]
        name = station.get("name")
        if isinstance(name, str) and 0 < len(name) <= 300:
            info = {"name": name}
            for key in ("url", "site", "logo"):
                value = station.get(key)
                if isinstance(value, str) and 0 < len(value) <= 2048:
                    url = urlsplit(value)
                    if url.scheme == "https" and url.hostname and not (url.username or url.password):
                        info[key] = value
            for key in ("countryCode", "credit", "tags"):
                value = station.get(key)
                if isinstance(value, str) and len(value) <= 300:
                    info[key] = value
            genres = station.get("genres")
            if isinstance(genres, list):
                info["genres"] = [tag for tag in genres[:32]
                                  if isinstance(tag, str) and 0 < len(tag) <= 60]
            if "url" in info:
                return {**choice, "station": info}
    raise ValueError


# Separate Codex browser profiles cannot see one another's BroadcastChannel.
AUDIO_CHANGED = Condition()
AUDIO_PLAYERS = {}


def local_audio(request, connection):
    if not isinstance(request, dict):
        raise ValueError
    player = request.get("id")
    action = request.get("action")
    if not isinstance(player, str) or not re.fullmatch("[a-z0-9]{1,32}", player):
        raise ValueError
    if action not in ("free", "auto", "claim", "watch", "release"):
        raise ValueError
    # Muted regression runs must never interrupt a real listening session.
    group = request.get("automated") is True
    with AUDIO_CHANGED:
        owner, expires, listener = AUDIO_PLAYERS.get(group, (None, 0, None))
        if action in ("free", "auto"):
            # Recheck at playback time. A user may have claimed the music
            # in another profile while this one was still buffering.
            free = owner == player or expires <= monotonic()
            if not free and listener is not None:
                # Reload can cancel the pending request and pagehide's release.
                # A readable HTTP/1.0 socket after the POST body indicates EOF.
                free = bool(select.select([listener], [], [], 0)[0])
            if action == "free" or not free:
                return free
        if action == "release":
            if owner == player:
                del AUDIO_PLAYERS[group]
                AUDIO_CHANGED.notify_all()
            return True
        if action == "watch" and owner != player:
            return False
        # Renew only the current player's lease. A disconnected page expires
        # without relying on pagehide or timers in a background tab.
        lease = (player, monotonic() + 25, connection)
        AUDIO_PLAYERS[group] = lease
        if action != "watch":
            AUDIO_CHANGED.notify_all()
        if AUDIO_CHANGED.wait_for(lambda: AUDIO_PLAYERS.get(group) is not lease, timeout=20):
            return False
        if select.select([connection], [], [], 0)[0]:
            del AUDIO_PLAYERS[group]
            return False
        # Allow a short gap between successive long polls.
        AUDIO_PLAYERS[group] = (player, monotonic() + 5, None)
        return True


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def send_json(self, status, value):
        data = json.dumps(value, allow_nan=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        path = urlsplit(self.path).path
        if path not in ("/__lab__/publish", "/__putsputs__/clear-cache", "/__putsputs__/asas-defaults",
                        "/__putsputs__/audio", "/__putsputs__/audio-selection"):
            self.send_error(404)
            return
        if (self.headers.get("Origin") != LAB_ORIGIN
                or self.headers.get("Host") != f"localhost:{PORT}"):
            self.send_error(403)
            return
        if self.headers.get_content_type() != "application/json":
            self.send_error(415)
            return
        if path in ("/__putsputs__/asas-defaults", "/__putsputs__/audio", "/__putsputs__/audio-selection"):
            try:
                size = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                self.send_error(400)
                return
            if not 0 < size <= 16384:
                self.send_error(413)
                return
            try:
                request = json.loads(self.rfile.read(size))
                if path.endswith("/audio"):
                    state = local_audio(request, self.connection)
                elif path.endswith("/audio-selection"):
                    state = audio_selection(request)
                else:
                    state = write_asas_action(request)
            except (ValueError, OverflowError):
                self.send_error(400)
                return
            except RuntimeError:
                self.send_json(409, {"error": "revision conflict"})
                return
            except OSError:
                self.send_error(500)
                return
            try:
                self.send_json(200, state)
            except (BrokenPipeError, ConnectionResetError):
                pass  # A long poll may outlive its tab.
            return
        if path == "/__putsputs__/clear-cache":
            # Only the requesting browser clears its HTTP cache. Cookies on
            # localhost can belong to other ports, so leave those to the app.
            self.send_response(204)
            self.send_header("Clear-Site-Data", '"cache"')
            self.end_headers()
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
        if path == "/__putsputs__/asas-defaults":
            if self.headers.get("Host") != f"localhost:{PORT}":
                self.send_error(403)
                return
            try:
                with ASAS_LOCK:
                    state = read_asas_state()
                self.send_json(200, state)
            except (ValueError, OSError):
                self.send_error(500)
            return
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
