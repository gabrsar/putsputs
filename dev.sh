
#!/usr/bin/env bash

set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"

cd "$PROJECT_ROOT"

exec python3 - "$PROJECT_ROOT" "$@" <<'PYTHON'
import argparse
import fcntl
import json
import os
import signal
import socket
import subprocess
import sys
import time
import urllib.request

from pathlib import Path

ROOT = Path(sys.argv[1]).resolve()
SERVER = ROOT / "dev-server.py"
DEV_DIR = ROOT / ".dev"

PORT = 7777
URL = f"http://localhost:{PORT}/"
HEALTH_URL = f"http://127.0.0.1:{PORT}/__putsputs_health__"

parser = argparse.ArgumentParser()

group = parser.add_mutually_exclusive_group()
group.add_argument("--restart", "-Restart", action="store_true")
group.add_argument("--stop", "-Stop", action="store_true")
group.add_argument("--status", "-Status", action="store_true")

parser.add_argument("--open", "-Open", action="store_true")

args = parser.parse_args(sys.argv[2:])

DEV_DIR.mkdir(exist_ok=True)

opener = urllib.request.build_opener(
    urllib.request.ProxyHandler({})
)


def get_health():
    try:
        with opener.open(HEALTH_URL, timeout=1.5) as response:
            health = json.load(response)

        if (
            health.get("project") == "putsputs"
            and health.get("port") == PORT
            and health.get("root")
            and Path(health["root"]).samefile(ROOT)
        ):
            return health

    except (OSError, ValueError, TypeError):
        pass

    return None


def get_project_servers():
    output = subprocess.check_output(
        ["ps", "-axww", "-o", "pid=", "-o", "command="],
        text=True,
    )

    servers = []

    for line in output.splitlines():
        parts = line.strip().split(None, 1)

        if len(parts) != 2:
            continue

        pid, command = parts
        executable, _, arguments = command.partition(" ")

        if Path(executable).name.lower().startswith("python"):
            try:
                if Path(arguments.strip().strip('"')).samefile(SERVER):
                    servers.append(int(pid))
            except OSError:
                pass

    return servers


def stop_project_servers():
    for pid in get_project_servers():

        # Recheck ownership before sending a signal.
        if pid not in get_project_servers():
            continue

        try:
            os.kill(pid, signal.SIGTERM)
        except ProcessLookupError:
            continue

        deadline = time.monotonic() + 5

        while time.monotonic() < deadline:
            if pid not in get_project_servers():
                break

            time.sleep(0.1)

        else:
            raise RuntimeError(
                f"Server PID {pid} did not terminate."
            )


def port_occupied():
    for host in ("127.0.0.1", "::1"):
        try:
            with socket.create_connection(
                (host, PORT), timeout=0.5
            ):
                return True
        except OSError:
            pass

    return False


def main():
    servers = get_project_servers()
    health = get_health()

    healthy = (
        health is not None
        and servers == [health.get("pid")]
    )

    if args.status:
        state = (
            "Healthy" if healthy
            else "Unhealthy" if servers
            else "Port occupied" if port_occupied()
            else "Stopped"
        )

        print(f"URL:       {URL}")
        print(f"PID:       {', '.join(map(str, servers)) or '-'}")
        print(f"State:     {state}")
        print(f"Instances: {len(servers)}")
        print(f"Project:   {ROOT}")

        return

    if args.stop or args.restart or not healthy:
        stop_project_servers()
        healthy = False

    if args.stop:
        print(f"PutsPuts stopped. {URL}")
        return

    if not healthy:
        if port_occupied():
            raise RuntimeError(
                f"Port {PORT} is occupied by another service. "
                "No fallback port will be used."
            )

        if not SERVER.is_file():
            raise RuntimeError(f"Missing server: {SERVER}")

        stdout_path = DEV_DIR / "server.log"
        stderr_path = DEV_DIR / "server-error.log"

        with stdout_path.open("a") as stdout, \
             stderr_path.open("a") as stderr:

            process = subprocess.Popen(
                [sys.executable, str(SERVER)],
                cwd=ROOT,
                stdin=subprocess.DEVNULL,
                stdout=stdout,
                stderr=stderr,
                start_new_session=True,
            )

        deadline = time.monotonic() + 10

        while time.monotonic() < deadline:
            if process.poll() is not None:
                raise RuntimeError(
                    f"Server exited. See {stderr_path}"
                )

            health = get_health()

            if health and health.get("pid") == process.pid:
                healthy = True
                break

            time.sleep(0.15)

        if not healthy:
            stop_project_servers()

            raise RuntimeError(
                f"Server failed its health check on port {PORT}."
            )

    print(f"PutsPuts healthy | {URL} | PID {health['pid']}")

    if args.open:
        chrome = Path("/Applications/Google Chrome.app")

        if chrome.exists():
            subprocess.run(
                ["open", "-a", str(chrome), URL],
                check=True,
            )
        else:
            subprocess.run(["open", URL], check=True)


try:
    with (DEV_DIR / "manager.lock").open("a") as lock:
        deadline = time.monotonic() + 15

        while True:
            try:
                fcntl.flock(
                    lock,
                    fcntl.LOCK_EX | fcntl.LOCK_NB,
                )
                break

            except BlockingIOError:
                if time.monotonic() >= deadline:
                    raise RuntimeError(
                        "Another PutsPuts management command "
                        "is still running."
                    )

                time.sleep(0.1)

        main()

except Exception as error:
    print(f"Error: {error}", file=sys.stderr)
    sys.exit(1)
PYTHON

