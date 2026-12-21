"""Only structured facts enter storage. Publisher prose and links are never interpreted."""

import re
from datetime import datetime, timedelta
from typing import Annotated, Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

from .config import SOURCES, Source
from .domain import Component, Event, Reading, Status, Update, utc
from .worker_log import log

type Label = Annotated[
    str,
    Field(min_length=1, max_length=250, pattern=r"^[^\x00-\x1f\x7f<>\u202a-\u202e\u2066-\u2069]+$"),
]
type Identifier = Annotated[str, Field(pattern=r"^[a-z0-9]{1,40}$")]


class External(BaseModel):
    model_config = ConfigDict(strict=True, extra="ignore", allow_inf_nan=False)


class Page(External):
    id: Identifier
    updated_at: AwareDatetime


class Part(External):
    name: Label


class LivePart(Part):
    id: Identifier
    status: (
        Identifier
        | Literal["degraded_performance", "partial_outage", "major_outage", "under_maintenance"]
    )
    group: bool = False
    group_id: Identifier | None = None


class Change(External):
    status: Annotated[str, Field(pattern=r"^[a-z_]{1,30}$")]
    created_at: AwareDatetime


class Notice(External):
    id: Identifier
    page_id: Identifier
    name: Label
    status: Literal[
        "investigating",
        "identified",
        "monitoring",
        "resolved",
        "postmortem",
        "scheduled",
        "in_progress",
        "verifying",
        "completed",
    ]
    started_at: AwareDatetime
    updated_at: AwareDatetime
    resolved_at: AwareDatetime | None = None
    scheduled_for: AwareDatetime | None = None
    scheduled_until: AwareDatetime | None = None
    incident_updates: list[Change] = Field(max_length=100)
    components: list[Part] = Field(max_length=100)


class Archive(External):
    page: Page
    incidents: list[Notice] = Field(max_length=100)


class Rollup(External):
    indicator: Identifier


class Summary(Archive):
    components: list[LivePart] = Field(max_length=150)
    scheduled_maintenances: list[Notice] = Field(max_length=100)
    status: Rollup


MAPPING = {
    "operational": Status.UP,
    "degraded_performance": Status.SLOW,
    "partial_outage": Status.OUT,
    "major_outage": Status.OUT,
    "under_maintenance": Status.WORK,
}


class Statuspage:
    def __init__(self, source: Source):
        self.source = source

    def validate(self, page: Page, now: datetime) -> None:
        if page.id != self.source.page or page.updated_at > now + timedelta(seconds=30):
            raise ValueError("Wrong publisher or time")

    def event(self, n: Notice, now: datetime, maintenance: bool = False) -> Event:
        if n.page_id != self.source.page or n.updated_at > now + timedelta(seconds=30):
            raise ValueError("Wrong event attribution")
        if maintenance:
            if n.status not in ("scheduled", "in_progress", "verifying") or not n.scheduled_for:
                raise ValueError("Invalid maintenance")
            start = n.scheduled_for
            if n.scheduled_until and n.scheduled_until < start:
                raise ValueError("Invalid schedule")
        else:
            start = n.started_at
            if (
                start > now + timedelta(seconds=30)
                or n.status in ("scheduled", "in_progress", "verifying", "completed")
                or (
                    n.resolved_at
                    and (n.resolved_at < start or n.resolved_at > now + timedelta(seconds=30))
                )
            ):
                raise ValueError("Invalid incident")
        closed = n.status in ("resolved", "postmortem")
        if closed != bool(n.resolved_at):
            raise ValueError("Inconsistent resolution")
        # Index explicit Australian state abbreviations in the title as mentions only.
        regions = (
            sorted(set(re.findall(r"\b(?:NSW|ACT|VIC|SA|WA|QLD|TAS|NT)\b", n.name)))
            if self.source.market == "australia"
            else []
        )
        return Event(
            key=n.id,
            title=n.name,
            kind="maintenance" if maintenance else "incident",
            started=utc(start),
            stage=n.status.replace("_", " ").capitalize(),
            published=utc(n.updated_at),
            observed=now,
            resolved=utc(n.resolved_at) if n.resolved_at else None,
            planned_end=utc(n.scheduled_until) if n.scheduled_until else None,
            components=[c.name for c in n.components],
            locations=regions,
            timeline=[
                Update(at=utc(c.created_at), stage=c.status.replace("_", " ").capitalize())
                for c in sorted(n.incident_updates, key=lambda c: c.created_at)
            ],
        )

    def history(self, raw: bytes, now: datetime) -> list[Event]:
        feed = Archive.model_validate_json(raw)
        self.validate(feed.page, now)
        if len({n.id for n in feed.incidents}) != len(feed.incidents):
            raise ValueError("Duplicate incident")
        events = []
        rejected = 0
        for n in feed.incidents:
            if n.page_id != self.source.page or n.updated_at > now + timedelta(seconds=30):
                raise ValueError("Wrong event attribution")
            if n.status not in ("resolved", "postmortem") or n.started_at < now - timedelta(
                days=366
            ):
                continue
            if n.resolved_at and n.resolved_at < n.started_at <= now:
                rejected += 1
                continue
            events.append(self.event(n, now))
        if rejected:
            log("history_interval_rejected", source=self.source.slug, count=rejected)
            if not events:
                raise ValueError("No valid intervals")
        return events

    def summary(self, raw: bytes, now: datetime) -> tuple[datetime, Reading]:
        feed = Summary.model_validate_json(raw)
        self.validate(feed.page, now)
        if len({c.id for c in feed.components}) != len(feed.components):
            raise ValueError("Duplicate component")
        groups = {c.id: c.name for c in feed.components if c.group}
        parts = [
            Component(
                name=(groups[c.group_id] + " · " if c.group_id and c.group_id in groups else "")
                + c.name,
                status=MAPPING.get(c.status, Status.UNKNOWN),
            )
            for c in feed.components
            if not c.group
        ]
        events = [self.event(n, now) for n in feed.incidents]
        if any(e.resolved for e in events):
            raise ValueError("Resolved event in live feed")
        work = [self.event(n, now, True) for n in feed.scheduled_maintenances]
        if len({e.key for e in events + work}) != len(events + work):
            raise ValueError("Duplicate event")
        states = {p.status for p in parts}
        if Status.OUT in states:
            status = Status.OUT
        elif Status.SLOW in states:
            status = Status.SLOW
        elif Status.WORK in states or any(e.stage in ("In progress", "Verifying") for e in work):
            status = Status.WORK
        elif states == {Status.UP} and feed.status.indicator == "none" and not events:
            status = Status.UP
        else:
            status = Status.UNKNOWN
        evidence = (
            f"{len(parts)} component reports · provider indicator {feed.status.indicator}"
            if status != Status.UNKNOWN
            else "Insufficient or conflicting component reports"
        )
        return utc(feed.page.updated_at), Reading(
            status=status, components=parts, events=events + work, evidence=evidence
        )


ADAPTERS = {slug: Statuspage(source) for slug, source in SOURCES.items()}
