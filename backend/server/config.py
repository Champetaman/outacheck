import os
from functools import cache
from pathlib import Path
from typing import TYPE_CHECKING, Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, TypeAdapter

if TYPE_CHECKING:
    from sqlalchemy import Engine

SUMMARY_PATH = "/api/v2/summary.json"
# Native feeds use their own region or instance identity in place of a Statuspage ID.
NATIVE_FEEDS = {
    "xbox": ("xnotify.xboxlive.com", "AU/en-AU", "/servicestatusv6/AU/en-AU", "australia"),
    "salesforce": ("api.status.salesforce.com", "AUS84", "/v1/instances/AUS84/status", "global"),
}


class Source(BaseModel):
    model_config = ConfigDict(frozen=True, strict=True, extra="forbid")
    slug: Annotated[str, Field(pattern="^[a-z-]{1,40}$")]
    name: str
    category: str
    host: Annotated[
        str,
        Field(max_length=253, pattern=r"^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$"),
    ]
    market: Literal["australia", "global"]
    page: Annotated[str, Field(pattern="^[a-z0-9]{12}$")] | Literal["AU/en-AU", "AUS84"]
    path: str = SUMMARY_PATH
    current_only: bool = False
    scope: str
    services: str
    interval: int
    freshness: int

    @property
    def period(self) -> int:
        seconds = int(os.getenv("POLL_" + self.slug.upper().replace("-", "_"), str(self.interval)))
        if not 120 <= seconds <= self.freshness // 2:
            raise ValueError("Invalid poll period")
        return seconds


def load_catalogue(raw: bytes) -> dict[str, Source]:
    sources = TypeAdapter(list[Source]).validate_json(raw)
    if any(s.slug == "all" for s in sources):
        raise ValueError("Reserved catalogue slug")
    for source in sources:
        identity = (source.host, source.page, source.path, source.market)
        if source.slug in NATIVE_FEEDS:
            if identity != NATIVE_FEEDS[source.slug] or not source.current_only:
                raise ValueError("Unexpected native feed")
        elif source.path != SUMMARY_PATH or len(source.page) != 12:
            raise ValueError("Unexpected Statuspage endpoint")
    for key in ("slug", "host", "page"):
        if len({getattr(s, key) for s in sources}) != len(sources):
            raise ValueError("Duplicate catalogue " + key)
    return {s.slug: s for s in sources}


SOURCES = load_catalogue(
    (Path(__file__).resolve().parents[2] / "shared" / "catalog.json").read_bytes()
)


def enabled() -> set[str]:
    value = os.getenv("ENABLED_SOURCES", "").strip()
    if value == "all":
        return set(SOURCES)
    slugs = {slug.strip() for slug in value.split(",") if slug.strip()}
    if not slugs <= SOURCES.keys():
        raise ValueError("Unrecognised source")
    return slugs


@cache
def engine() -> Engine:
    from sqlalchemy import URL, create_engine

    url: str | URL
    if path := os.getenv("DATABASE_URL_FILE"):
        url = Path(path).read_text().strip()
    elif role := os.getenv("DB_ROLE"):
        if role not in ("reader", "writer", "owner"):
            raise ValueError("Unrecognised role")
        url = URL.create(
            "postgresql+psycopg",
            username=role,
            host="db",
            database="monitor",
            password=Path("/run/secrets/" + role).read_text().strip(),
        )
    else:
        url = os.environ["DATABASE_URL"]
    return create_engine(url, pool_pre_ping=True, hide_parameters=True)
