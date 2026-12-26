import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import UTC, datetime

from sqlalchemy.orm import Session

from .adapters import ADAPTERS
from .config import SOURCES, enabled, engine
from .domain import save, save_events
from .worker_log import log


def request(slug: str, kind: str) -> bytes:
    for attempt in range(2):
        try:
            return subprocess.run(  # noqa: S603 - internal module and fixed catalogue arguments
                [sys.executable, "-m", "server.transport", slug, kind],
                capture_output=True,
                timeout=14,
                check=True,
            ).stdout
        except subprocess.SubprocessError, OSError:
            if attempt:
                raise
            time.sleep(2)
    raise RuntimeError("Retry limit reached")


def poll(slug: str, kind: str) -> bool:
    src = SOURCES[slug]
    adapter = ADAPTERS[slug]
    try:
        raw = request(slug, kind)
        now = datetime.now(UTC)
        with Session(engine()) as session, session.begin():
            if kind == "summary":
                published, reading = adapter.summary(raw, now)
                save(session, src, now, published, reading)
            else:
                save_events(session, src, adapter.history(raw, now))
    except Exception as exc:
        log("poll_failed", source=slug, feed=kind, error=type(exc).__name__)
        return False
    log("poll_ok", source=slug, feed=kind)
    return True


def main(once: bool) -> int:
    due = {
        (s, k): 0.0
        for s in sorted(enabled())
        for k in ("summary", "history")
        if k == "summary" or not SOURCES[s].current_only
    }
    if not due:
        log("no_sources_enabled")
    # Separate batches avoid concurrent writes to the same publisher's records.
    with ThreadPoolExecutor(max_workers=3) as pool:
        while True:
            success = True
            for kind in ("summary", "history"):
                jobs = {
                    pool.submit(poll, slug, kind): slug
                    for (slug, feed), deadline in due.items()
                    if feed == kind and deadline <= time.monotonic()
                }
                for job in as_completed(jobs):
                    slug = jobs[job]
                    success = job.result() and success
                    due[slug, kind] = time.monotonic() + (
                        SOURCES[slug].period if kind == "summary" else 3600
                    )
            if once:
                return 0 if success else 1
            time.sleep(2)


if __name__ == "__main__":
    sys.exit(main("--once" in sys.argv))
