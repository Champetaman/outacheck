import json
import time
from collections.abc import Awaitable, Callable
from datetime import UTC, datetime
from ipaddress import ip_address, ip_network

from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import SOURCES, enabled, engine
from .db import Snapshot
from .domain import Report, report

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None, redirect_slashes=False)


class Budget:
    def __init__(self) -> None:
        self.minute = -1
        self.counts: dict[str, int] = {}
        self.total = 0

    def allow(self, client: str) -> bool:
        minute = int(time.monotonic() // 60)
        if self.minute != minute:
            self.minute = minute
            self.total = 0
            self.counts.clear()
        if self.total >= 1200:
            return False
        try:
            addr = ip_address(client)
            key = str(ip_network((addr, 64), strict=False)) if addr.version == 6 else str(addr)
        except ValueError:
            key = "local"
        count = self.counts.get(key, 0)
        if count >= 60:
            return False
        self.total += 1
        self.counts[key] = count + 1
        return True


budget = Budget()


@app.middleware("http")
async def guard(request: Request, call_next: Callable[[Request], Awaitable[Response]]) -> Response:
    response: Response
    if not budget.allow(request.client.host if request.client else "local"):
        response = JSONResponse({"detail": "Too many requests"}, 429, headers={"Retry-After": "60"})
    elif request.method != "GET":
        response = Response(status_code=405, headers={"Allow": "GET"})
    elif (
        request.scope["raw_path"] not in (b"/api/v1/status", b"/api/health")
        or request.url.query
        or request.headers.get("content-length", "0") != "0"
        or "transfer-encoding" in request.headers
    ):
        response = Response(status_code=400)
    else:
        try:
            response = await call_next(request)
        except Exception:
            print(json.dumps({"event": "request_failed"}), flush=True)
            response = JSONResponse({"detail": "Temporarily unavailable"}, 503)
    response.headers.update(
        {
            "Cache-Control": "no-store",
            "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "no-referrer",
            "Strict-Transport-Security": "max-age=31536000",
        }
    )
    return response


class Overview(BaseModel):
    generated: datetime
    reports: list[Report]


@app.get("/api/v1/status")
def overview() -> Overview:
    now = datetime.now(UTC)
    active = enabled()
    with Session(engine()) as db:
        return Overview(
            generated=now, reports=[report(db, s, now, s.slug in active) for s in SOURCES.values()]
        )


@app.get("/api/health")
def health() -> dict[str, bool]:
    with Session(engine()) as db:
        db.execute(select(Snapshot.source).limit(1))
    return {"ready": True}
