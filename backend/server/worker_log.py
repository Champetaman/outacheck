"""Write a complete JSON line per worker event, even during concurrent polls."""

import json
from threading import Lock

_lock = Lock()


def log(event: str, **fields: str | int) -> None:
    with _lock:
        print(json.dumps({"event": event, **fields}), flush=True)
