"""Only structured facts enter storage. Publisher prose and links are never interpreted."""

import re
from datetime import UTC, datetime, timedelta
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
        evidence = f"{len(parts)} component reports · provider indicator {feed.status.indicator}"
        if status == Status.UNKNOWN:
            if not parts:
                evidence = "The provider did not report any individual components"
            elif Status.UNKNOWN in states:
                evidence = "The provider reported an unrecognised component status"
            elif events:
                incidents = (
                    "1 open incident" if len(events) == 1 else f"{len(events)} open incidents"
                )
                evidence = f"All reported components are operational, but the provider still has {incidents}"
            else:
                evidence = (
                    "All reported components are operational, but the provider’s overall "
                    "status does not confirm this"
                )
        return utc(feed.page.updated_at), Reading(
            status=status, components=parts, events=events + work, evidence=evidence
        )


class XboxState(External):
    Id: int
    Name: Label


class Scenario(External):
    Id: int
    Status: XboxState
    Incidents: list[dict[str, object]] = Field(max_length=100)


class XboxService(External):
    Id: int
    Name: Label
    Status: XboxState
    Scenarios: list[Scenario] = Field(min_length=1, max_length=100)


class XboxOverall(External):
    Id: int
    State: Label
    LastUpdated: AwareDatetime


class XboxRollup(External):
    Overall: XboxOverall
    SelectedScenarios: XboxOverall


class XboxSummary(External):
    Status: XboxRollup
    CoreServices: list[XboxService] = Field(max_length=30)
    Titles: list[XboxService] = Field(max_length=30)


def xbox_state(name: str, code: int) -> Status:
    # Microsoft sends an explicit state and ID even when no services are affected.
    if (name, code) == ("None", 1):
        return Status.UP
    if code != 1:
        return {"Limited": Status.SLOW, "Major outage": Status.OUT}.get(name, Status.UNKNOWN)
    return Status.UNKNOWN


def xbox_summary(raw: bytes, now: datetime) -> tuple[datetime, Reading]:
    feed = XboxSummary.model_validate_json(raw)
    # No page ID in this format. Bind the AU endpoint to both sets of service IDs.
    if sorted(c.Id for c in feed.CoreServices) != [13, 14, 20, 21, 22, 23, 24, 25, 26] or sorted(
        c.Id for c in feed.Titles
    ) != [15, 16]:
        raise ValueError("Unexpected Xbox categories")
    totals = (feed.Status.Overall, feed.Status.SelectedScenarios)
    if any(not -30 <= (now - t.LastUpdated).total_seconds() <= 300 for t in totals):
        raise ValueError("Invalid Xbox timestamp")
    signals = {xbox_state(t.State, t.Id) for t in totals}
    parts = []
    seen: set[int] = set()
    for service in feed.CoreServices + feed.Titles:
        states = {xbox_state(service.Status.Name, service.Status.Id)}
        for scenario in service.Scenarios:
            if scenario.Id in seen:
                raise ValueError("Duplicate Xbox scenario")
            seen.add(scenario.Id)
            state = xbox_state(scenario.Status.Name, scenario.Status.Id)
            states.add(Status.UNKNOWN if state == Status.UP and scenario.Incidents else state)
        status = aggregate(states)
        signals.add(status)
        parts.append(Component(name=service.Name, status=status))
    return utc(feed.Status.Overall.LastUpdated), Reading(
        status=aggregate(signals), components=parts, evidence="Xbox service and scenario reports"
    )


def aggregate(states: set[Status]) -> Status:
    for status in (Status.OUT, Status.SLOW, Status.UNKNOWN):
        if status in states:
            return status
    return Status.UP if states == {Status.UP} else Status.UNKNOWN


class SalesforceProduct(External):
    key: Literal["Salesforce_Services"]
    isActive: bool


class SalesforceIncident(External):
    id: int
    status: Label
    instanceKeys: list[Label] = Field(max_length=2000)
    updatedAt: AwareDatetime


class SalesforceSummary(External):
    key: Literal["AUS84"]
    environment: Literal["production"]
    location: Literal["APAC"]
    isActive: bool
    status: Label
    updatedAt: AwareDatetime
    Products: list[SalesforceProduct] = Field(min_length=1, max_length=1)
    Incidents: list[SalesforceIncident] = Field(max_length=100)


def salesforce_summary(raw: bytes, now: datetime) -> tuple[datetime, Reading]:
    feed = SalesforceSummary.model_validate_json(raw)
    # Salesforce is withdrawing public Core status on 15/02/2027.
    if now >= datetime(2027, 2, 15, tzinfo=UTC):
        raise ValueError("Public Core status retired")
    if (
        not feed.isActive
        or not feed.Products[0].isActive
        or feed.updatedAt > now + timedelta(seconds=30)
    ):
        raise ValueError("Invalid Salesforce instance")
    if len({i.id for i in feed.Incidents}) != len(feed.Incidents) or any(
        feed.key not in i.instanceKeys or i.updatedAt > now + timedelta(seconds=30)
        for i in feed.Incidents
    ):
        raise ValueError("Invalid Salesforce incident")
    status = {
        "OK": Status.UP,
        "MAJOR_INCIDENT": Status.OUT,
        "MINOR_INCIDENT": Status.SLOW,
        "MAINTENANCE": Status.WORK,
    }.get(feed.status, Status.UNKNOWN)
    if status == Status.UP and any(i.status != "Resolved" for i in feed.Incidents):
        status = Status.UNKNOWN
    return utc(feed.updatedAt), Reading(
        status=status,
        components=[Component(name="Sales and Service · AUS84", status=status)],
        evidence="Salesforce Trust instance report for AUS84 only",
    )


class Adapter:
    def __init__(self, source: Source):
        self.source = source

    def summary(self, raw: bytes, now: datetime) -> tuple[datetime, Reading]:
        if self.source.slug == "xbox":
            return xbox_summary(raw, now)
        if self.source.slug == "salesforce":
            return salesforce_summary(raw, now)
        return Statuspage(self.source).summary(raw, now)

    def history(self, raw: bytes, now: datetime) -> list[Event]:
        if self.source.current_only:
            raise ValueError("Current reports only")
        return Statuspage(self.source).history(raw, now)


ADAPTERS = {slug: Adapter(source) for slug, source in SOURCES.items()}
