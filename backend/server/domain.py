from datetime import UTC, datetime, timedelta
from enum import StrEnum
from typing import Literal

from pydantic import AwareDatetime, BaseModel, Field
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from .config import Source
from .db import Record, Snapshot


class Status(StrEnum):
    UP = "Operational"
    SLOW = "Degraded Performance"
    OUT = "Service Outage"
    WORK = "Scheduled Maintenance"
    UNKNOWN = "Unknown"


class Component(BaseModel):
    name: str
    status: Status


class Update(BaseModel):
    at: AwareDatetime
    stage: str


class Event(BaseModel):
    key: str
    title: str
    stage: str
    kind: Literal["incident", "maintenance"]
    started: AwareDatetime
    published: AwareDatetime
    observed: AwareDatetime
    resolved: AwareDatetime | None = None
    planned_end: AwareDatetime | None = None
    components: list[str]
    timeline: list[Update]
    locations: list[str] = Field(default_factory=list)
    restoration: AwareDatetime | None = None
    alternatives: list[str] = Field(default_factory=list)
    # Populated only by a source explicitly recording an outage interval.
    outage_start: AwareDatetime | None = None
    outage_end: AwareDatetime | None = None


class Reading(BaseModel):
    status: Status = Status.UNKNOWN
    components: list[Component] = Field(default_factory=list)
    events: list[Event] = Field(default_factory=list)
    evidence: str = "No verified observation available"


class Report(Reading):
    slug: str
    market: Literal["australia", "global"]
    url: str
    scope: str
    observed: AwareDatetime | None = None
    published: AwareDatetime | None = None
    expires: AwareDatetime | None = None
    history: list[Event] = Field(default_factory=list)
    truncated: bool = False


def utc(d: datetime) -> datetime:
    # SQLite loses offsets. Every write below is normalised to UTC.
    return d.replace(tzinfo=UTC) if d.tzinfo is None else d.astimezone(UTC)


def save_events(session: Session, source: Source, events: list[Event]) -> None:
    for item in events:
        row = session.get(Record, (source.slug, item.key))
        if row and utc(row.published) >= item.published:
            continue
        session.merge(
            Record(
                source=source.slug,
                key=item.key,
                observed=utc(item.observed),
                started=utc(item.started),
                published=utc(item.published),
                data=item.model_dump(mode="json"),
            )
        )


def save(
    session: Session, source: Source, observed: datetime, published: datetime, data: Reading
) -> None:
    observed = utc(observed)
    if session.get(Snapshot, (source.slug, observed)):
        return
    last = session.scalar(
        select(Snapshot)
        .where(Snapshot.source == source.slug)
        .order_by(Snapshot.observed.desc())
        .limit(1)
    )
    if last and (utc(last.observed) > observed or utc(last.published) > published):
        raise ValueError("Superseded feed")
    session.add(
        Snapshot(
            source=source.slug,
            observed=observed,
            published=utc(published),
            data=data.model_dump(mode="json"),
        )
    )
    save_events(session, source, data.events)
    session.execute(
        delete(Snapshot)
        .execution_options(synchronize_session=False)
        .where(Snapshot.source == source.slug, Snapshot.observed < observed - timedelta(days=90))
    )


def report(session: Session, source: Source, now: datetime, active: bool) -> Report:
    result = Report(
        slug=source.slug,
        market=source.market,
        url="https://" + source.host + source.path,
        scope=source.scope,
    )
    if not active:
        result.evidence = "Live checks are not enabled"
        return result
    last = session.scalar(
        select(Snapshot)
        .where(Snapshot.source == source.slug)
        .order_by(Snapshot.observed.desc())
        .limit(1)
    )
    if last:
        observed = utc(last.observed)
        expires = observed + timedelta(seconds=source.freshness)
        result.observed = observed
        result.published = utc(last.published)
        result.expires = expires
        data = Reading.model_validate(last.data)
        if observed <= now < expires:
            result.status = data.status
            result.components = data.components
            result.events = data.events
            result.evidence = data.evidence
        else:
            result.components = [
                Component(name=c.name, status=Status.UNKNOWN) for c in data.components
            ]
            result.evidence = "Last check has expired"
    if source.current_only:
        return result
    rows = session.scalars(
        select(Record)
        .where(Record.source == source.slug, Record.started >= now - timedelta(days=366))
        .order_by(Record.started.desc())
        .limit(251)
    ).all()
    result.truncated = len(rows) > 250
    current = {e.key for e in result.events}
    for row in rows[:250]:
        item = Event.model_validate(row.data)
        if item.resolved and item.kind == "incident" and item.key not in current:
            result.history.append(item)
    return result
