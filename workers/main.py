"""Private WSGI endpoint. Keep parser limits scoped to a disposable child."""
import os
from pathlib import Path
import subprocess
import sys
from threading import BoundedSemaphore

slots = BoundedSemaphore(2)


def app(environ, start_response):
    def respond(status, data=b'{"error":"invalid"}'):
        start_response(status, [("Content-Type", "application/json"),
                                ("Cache-Control", "no-store"),
                                ("Content-Length", str(len(data)))])
        return [data]

    if environ.get("PATH_INFO") != "/extract":
        return respond("404 Not Found")
    if environ.get("REQUEST_METHOD") != "POST":
        return respond("405 Method Not Allowed")
    if environ.get("CONTENT_TYPE", "").split(";")[0] != "application/json":
        return respond("415 Unsupported Media Type")
    try:
        size = int(environ.get("CONTENT_LENGTH") or 0)
    except ValueError:
        return respond("400 Bad Request")
    if not 0 < size <= 3000000:
        return respond("413 Payload Too Large")
    if not slots.acquire(blocking=False):
        return respond("503 Service Unavailable")
    try:
        body = environ["wsgi.input"].read(size)
        if len(body) != size:
            return respond("400 Bad Request")
        env = {k: os.environ[k] for k in ("PATH", "SYSTEMROOT", "APPDATA", "USERPROFILE")
               if k in os.environ}
        env["PYTHONPATH"] = os.pathsep.join(p for p in sys.path if p)
        result = subprocess.run(
            [sys.executable, "-P", "-B", str(Path(__file__).with_name("extract.py"))],
            env=env, input=body, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            timeout=8, check=True,
        )
        if len(result.stdout) > 800000:
            return respond("503 Service Unavailable")
        return respond("200 OK", result.stdout)
    except (OSError, subprocess.SubprocessError):
        return respond("503 Service Unavailable")
    finally:
        slots.release()
