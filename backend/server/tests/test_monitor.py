import json
import socket
import subprocess
import time
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine, func, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from server import api, transport, worker
from server.adapters import ADAPTERS
from server.config import NATIVE_FEEDS, SOURCES, enabled, load_catalogue
from server.db import Base, Record, Snapshot
from server.domain import Status, report, save, save_events

NOW = datetime(2026, 1, 1, tzinfo=UTC)
STAMP = NOW.isoformat()
SOURCE = SOURCES["ubank"]
ADAPTER = ADAPTERS["ubank"]


def payload(slug: str = "ubank", status: str = "operational") -> dict[str, Any]:
    return {
        "page": {"id": SOURCES[slug].page, "updated_at": STAMP},
        "status": {"indicator": "none"},
        "components": [{"name": "Example component", "id": "part1", "status": status}],
        "incidents": [],
        "scheduled_maintenances": [],
    }


def notice() -> dict[str, Any]:
    return {
        "name": "Example in NSW",
        "id": "event1",
        "page_id": SOURCE.page,
        "status": "investigating",
        "started_at": (NOW - timedelta(hours=1)).isoformat(),
        "updated_at": STAMP,
        "components": [],
        "incident_updates": [
            {"created_at": STAMP, "status": "investigating", "body": "<script>ignored</script>"}
        ],
    }


def encode(data: dict[str, Any]) -> bytes:
    return json.dumps(data).encode()


@pytest.fixture
def db() -> Engine:
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    return engine


@pytest.mark.parametrize("slug", [s for s in SOURCES if s not in NATIVE_FEEDS])
def test_attribution(slug: str) -> None:
    feed = payload(slug)
    assert ADAPTERS[slug].summary(encode(feed), NOW)[1].status == Status.UP
    feed["page"]["id"] = "unknown"
    with pytest.raises(ValueError):
        ADAPTERS[slug].summary(encode(feed), NOW)


def xbox_payload() -> dict[str, Any]:
    state = {"Name": "None", "Id": 1}
    total = {"State": "None", "Id": 1, "LastUpdated": STAMP}

    def category(key: int) -> dict[str, Any]:
        return {
            "Id": key,
            "Name": f"Category {key}",
            "Status": state,
            "Scenarios": [{"Id": key + 100, "Status": state, "Incidents": []}],
        }

    return {
        "Status": {"Overall": total, "SelectedScenarios": total},
        "CoreServices": [category(k) for k in (13, 14, 20, 21, 22, 23, 24, 25, 26)],
        "Titles": [category(15), category(16)],
    }


def salesforce_payload() -> dict[str, Any]:
    return {
        "key": "AUS84",
        "location": "APAC",
        "environment": "production",
        "isActive": True,
        "updatedAt": STAMP,
        "Products": [{"key": "Salesforce_Services", "isActive": True}],
        "Incidents": [],
        "status": "OK",
    }


@pytest.mark.parametrize("slug", NATIVE_FEEDS)
def test_pinned_current_feeds(slug: str, db: Engine) -> None:
    src = SOURCES[slug]
    adapter = ADAPTERS[slug]
    feed = xbox_payload() if slug == "xbox" else salesforce_payload()
    published, reading = adapter.summary(encode(feed), NOW)
    assert reading.status == Status.UP
    for change in ({"page": "abcdefghijkl"}, {"path": "//other"}, {"current_only": False}):
        with pytest.raises(ValueError):
            load_catalogue(json.dumps([src.model_dump() | change]).encode())
    with pytest.raises(ValueError):
        transport.fetch(slug, "history")
    with pytest.raises(ValueError):
        adapter.history(encode(feed), NOW)
    with Session(db) as session:
        save(session, src, NOW, published, reading)
        assert report(session, src, NOW, True).url == "https://" + src.host + src.path
        with pytest.raises(ValueError):
            adapter.summary(b"{}", NOW + timedelta(seconds=10))
        expired = report(session, src, NOW + timedelta(seconds=src.freshness), True)
        assert expired.status == Status.UNKNOWN
        assert all(c.status == Status.UNKNOWN for c in expired.components)


def test_xbox_requires_explicit_consistent_categories_and_scenarios() -> None:
    adapter = ADAPTERS["xbox"]
    feed = xbox_payload()
    with pytest.raises(ValueError):
        adapter.summary(encode(feed), NOW + timedelta(minutes=6))
    category = feed["CoreServices"][0]
    scenario = category["Scenarios"][0]
    scenario["Incidents"] = [{"body": "ignored"}]
    assert adapter.summary(encode(feed), NOW)[1].status == Status.UNKNOWN
    scenario["Status"] = {"Name": "Limited", "Id": 2}
    assert adapter.summary(encode(feed), NOW)[1].status == Status.SLOW
    scenario["Status"] = {"Name": "None", "Id": 2}
    assert adapter.summary(encode(feed), NOW)[1].status == Status.UNKNOWN
    category["Scenarios"].append(scenario)
    with pytest.raises(ValueError, match="Duplicate"):
        adapter.summary(encode(feed), NOW)
    feed["CoreServices"].pop()
    with pytest.raises(ValueError, match="categories"):
        adapter.summary(encode(feed), NOW)


def test_salesforce_requires_active_matching_instance() -> None:
    adapter = ADAPTERS["salesforce"]
    feed = salesforce_payload()
    for change in ({"key": "AUS85"}, {"environment": "sandbox"}, {"isActive": False}):
        with pytest.raises(ValueError):
            adapter.summary(encode(feed | change), NOW)
    with pytest.raises(ValueError, match="retired"):
        adapter.summary(encode(feed), datetime(2027, 2, 15, tzinfo=UTC))
    incident = {"id": 1, "status": "Investigating", "instanceKeys": ["AUS84"], "updatedAt": STAMP}
    feed["Incidents"] = [incident]
    assert adapter.summary(encode(feed), NOW)[1].status == Status.UNKNOWN
    feed["Incidents"].append(incident)
    with pytest.raises(ValueError):
        adapter.summary(encode(feed), NOW)
    feed["Incidents"] = [incident | {"instanceKeys": ["AUS85"]}]
    with pytest.raises(ValueError):
        adapter.summary(encode(feed), NOW)


@pytest.mark.parametrize(
    ("state", "expected"),
    [
        ("degraded_performance", Status.SLOW),
        ("partial_outage", Status.OUT),
        ("major_outage", Status.OUT),
        ("under_maintenance", Status.WORK),
        ("unexpected", Status.UNKNOWN),
    ],
)
def test_component_mapping(state: str, expected: Status) -> None:
    assert ADAPTER.summary(encode(payload(status=state)), NOW)[1].status == expected


def test_conflicting_and_missing() -> None:
    feed = payload()
    feed["components"] = []
    assert ADAPTER.summary(encode(feed), NOW)[1].status == Status.UNKNOWN
    feed = payload()
    feed["incidents"] = [notice()]
    result = ADAPTER.summary(encode(feed), NOW)[1]
    assert result.status == Status.UNKNOWN
    assert "1 open incident" in result.evidence
    assert result.events[0].locations == ["NSW"]
    assert "script" not in result.model_dump_json()
    feed["incidents"][0]["name"] = "<img src=x>"
    with pytest.raises(ValueError):
        ADAPTER.summary(encode(feed), NOW)
    with pytest.raises(ValueError):
        ADAPTER.summary(b'{"incidents":[]}', NOW)


def test_operational_components_with_open_incidents(db: Engine) -> None:
    source = SOURCES["wise"]
    feed = payload(source.slug)
    feed["incidents"] = [
        notice() | {"id": key, "status": stage, "page_id": source.page}
        for key, stage in (("one", "identified"), ("two", "monitoring"))
    ]
    published, reading = ADAPTERS[source.slug].summary(encode(feed), NOW)
    with Session(db) as session:
        save(session, source, NOW, published, reading)
        current = report(session, source, NOW, True)
        assert current.status == Status.UNKNOWN
        assert current.components[0].status == Status.UP
        assert "operational" in current.evidence and "2 open incidents" in current.evidence
        expired = report(session, source, NOW + timedelta(seconds=source.freshness), True)
        assert expired.evidence == "Last check has expired" and not expired.events
    feed["incidents"] = []
    feed["status"]["indicator"] = "minor"
    conflict = ADAPTERS[source.slug].summary(encode(feed), NOW)[1]
    assert conflict.status == Status.UNKNOWN and "overall status" in conflict.evidence
    feed["status"]["indicator"] = "none"
    assert ADAPTERS[source.slug].summary(encode(feed), NOW)[1].status == Status.UP


def test_invalid_interval() -> None:
    feed = payload()
    feed["incidents"] = [
        notice() | {"status": "resolved", "resolved_at": (NOW - timedelta(days=1)).isoformat()}
    ]
    with pytest.raises(ValueError):
        ADAPTER.history(encode(feed), NOW)
    assert ADAPTER.history(encode(feed), NOW + timedelta(days=367)) == []


def test_mixed_history(capsys: pytest.CaptureFixture[str]) -> None:
    feed = payload()
    valid = notice() | {"status": "resolved", "resolved_at": STAMP}
    bad = valid | {"id": "event2", "resolved_at": (NOW - timedelta(days=2)).isoformat()}
    feed["incidents"] = [bad, valid]
    assert [e.key for e in ADAPTER.history(encode(feed), NOW)] == ["event1"]
    assert json.loads(capsys.readouterr().out) == {
        "event": "history_interval_rejected",
        "source": "ubank",
        "count": 1,
    }
    bad["page_id"] = "wrong"
    with pytest.raises(ValueError):
        ADAPTER.history(encode(feed), NOW)


def test_global_and_group_scope() -> None:
    feed = payload("lightspeed")
    feed["components"][0]["group_id"] = "g1"
    feed["components"].append(
        {"id": "g1", "name": "Retail", "status": "operational", "group": True}
    )
    feed["incidents"] = [notice() | {"page_id": SOURCES["lightspeed"].page}]
    result = ADAPTERS["lightspeed"].summary(encode(feed), NOW)[1]
    assert [c.name for c in result.components] == ["Retail · Example component"]
    assert result.events[0].locations == []


def test_catalogue_constraints() -> None:
    entry = SOURCE.model_dump()
    for host in (
        "localhost",
        "192.168.1.1",
        "user@example.org",
        "example.org/path",
        "example.org:443",
    ):
        with pytest.raises(ValueError):
            load_catalogue(json.dumps([entry | {"host": host}]).encode())
    for key in ("slug", "page", "host"):
        with pytest.raises(ValueError):
            load_catalogue(
                json.dumps([entry, SOURCES["tyro"].model_dump() | {key: entry[key]}]).encode()
            )


def test_source_selection(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("ENABLED_SOURCES", raising=False)
    assert enabled() == set()
    monkeypatch.setenv("ENABLED_SOURCES", " ")
    assert enabled() == set()
    monkeypatch.setenv("ENABLED_SOURCES", " ubank, tyro,ubank ")
    assert enabled() == {"ubank", "tyro"}
    for invalid in ("*", "all,tyro", "tyro,unknown"):
        monkeypatch.setenv("ENABLED_SOURCES", invalid)
        with pytest.raises(ValueError):
            enabled()
    with pytest.raises(ValueError):
        load_catalogue(json.dumps([SOURCE.model_dump() | {"slug": "all"}]).encode())


def test_all_reports_enabled(db: Engine, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ENABLED_SOURCES", "all")
    monkeypatch.setattr(api, "engine", lambda: db)
    data = api.overview()
    assert {r.slug for r in data.reports} == set(SOURCES)
    assert all(r.evidence == "No verified observation available" for r in data.reports)
    assert "payway" not in SOURCES and "PayWay" in SOURCES["qvalent"].services


@pytest.mark.parametrize("selection", ["all", ",".join(SOURCES)])
def test_all_enabled_once(monkeypatch: pytest.MonkeyPatch, selection: str) -> None:
    calls: list[tuple[str, str]] = []

    def fake(slug: str, kind: str) -> bool:
        calls.append((slug, kind))
        return slug != "ubank"

    monkeypatch.setenv("ENABLED_SOURCES", selection)
    monkeypatch.setattr(worker, "poll", fake)
    assert worker.main(True) == 1
    expected = [(s, "summary") for s in SOURCES]
    expected.extend((s, "history") for s, src in SOURCES.items() if not src.current_only)
    assert sorted(calls) == sorted(expected)
    assert all(k == "summary" for _, k in calls[: len(SOURCES)])


def test_maintenance() -> None:
    feed = payload()
    event = notice() | {
        "status": "scheduled",
        "scheduled_for": (NOW + timedelta(days=1)).isoformat(),
    }
    feed["scheduled_maintenances"] = [event]
    assert ADAPTER.summary(encode(feed), NOW)[1].status == Status.UP
    event.update(status="in_progress", scheduled_for=STAMP)
    assert ADAPTER.summary(encode(feed), NOW)[1].status == Status.WORK


def test_duplicate_components_and_notices() -> None:
    feed = payload("telair")
    feed["components"] *= 2
    with pytest.raises(ValueError, match="Duplicate component"):
        ADAPTERS["telair"].summary(encode(feed), NOW)
    feed = payload("qvalent")
    feed["incidents"] = [notice() | {"page_id": SOURCES["qvalent"].page}] * 2
    with pytest.raises(ValueError, match="Duplicate event"):
        ADAPTERS["qvalent"].summary(encode(feed), NOW)
    with pytest.raises(ValueError, match="Duplicate incident"):
        ADAPTERS["qvalent"].history(encode(feed), NOW)


def test_duplicate_stale_history(db: Engine) -> None:
    feed = payload()
    feed["incidents"] = [notice() | {"status": "resolved", "resolved_at": STAMP}]
    events = ADAPTER.history(encode(feed), NOW)
    with Session(db) as session:
        save_events(session, SOURCE, events)
        save_events(session, SOURCE, events)
        initial = report(session, SOURCE, NOW, True)
        assert initial.status == Status.UNKNOWN and len(initial.history) == 1
        published, reading = ADAPTER.summary(encode(payload()), NOW)
        for _ in range(2):
            save(session, SOURCE, NOW, published, reading)
        assert session.scalar(select(func.count()).select_from(Snapshot)) == 1
        session.expire_all()
        save(session, SOURCE, NOW + timedelta(seconds=1), published, reading)
        assert session.scalar(select(func.count()).select_from(Snapshot)) == 2
        assert session.scalar(select(func.count()).select_from(Record)) == 1
        assert report(session, SOURCE, NOW + timedelta(seconds=1), True).status == Status.UP
        assert not report(session, SOURCE, NOW, False).history
        stale = report(session, SOURCE, NOW + timedelta(seconds=SOURCE.freshness + 1), True)
        assert stale.status == stale.components[0].status == Status.UNKNOWN
        assert (
            stale.observed == NOW + timedelta(seconds=1)
            and not stale.events
            and len(stale.history) == 1
        )
        with pytest.raises(ValueError):
            save(session, SOURCE, NOW + timedelta(minutes=3), NOW - timedelta(seconds=10), reading)


def test_retries(monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]) -> None:
    attempts = []

    def fail(*args: Any, **kwargs: Any) -> None:
        attempts.append(1)
        raise subprocess.TimeoutExpired("sensitive", 14)

    monkeypatch.setattr(subprocess, "run", fail)
    monkeypatch.setattr(time, "sleep", lambda _: None)
    assert not worker.poll("ubank", "summary")
    assert len(attempts) == 2 and "sensitive" not in capsys.readouterr().out


@pytest.mark.parametrize(
    "ip", ["127.0.0.1", "169.254.169.254", "::1", "10.0.0.1", "ff02::1", "::ffff:127.0.0.1"]
)
def test_mixed_dns(monkeypatch: pytest.MonkeyPatch, ip: str) -> None:
    monkeypatch.setattr(
        socket,
        "getaddrinfo",
        lambda *a, **k: [(0, 0, 0, 0, (x, 443)) for x in ("1.1.1.1", ip)],
    )
    with pytest.raises(ValueError):
        transport.destinations(SOURCE.host)
    with pytest.raises(KeyError):
        transport.fetch("http://localhost", "summary")


def test_api(db: Engine, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(api, "engine", lambda: db)
    monkeypatch.setattr(api, "budget", api.Budget())
    with TestClient(api.app) as client:
        r = client.get("/api/v1/status", headers={"Origin": "https://example.org"})
        assert r.status_code == 200 and "access-control-allow-origin" not in r.headers
        assert r.headers["cache-control"] == "no-store"
        assert {s["slug"]: s["market"] for s in r.json()["reports"]} == {
            k: v.market for k, v in SOURCES.items()
        }
        assert client.post("/api/v1/status").status_code == 405
        assert client.get("/api/v1/status?q=1").status_code == 400
        assert client.get("/api/%2e%2e/private").status_code == 400
        assert client.get("/api/health").status_code == 200
        monkeypatch.setattr(api, "engine", lambda: None)
        monkeypatch.setenv("ENABLED_SOURCES", "ubank")
        assert client.get("/api/v1/status").status_code == 503
        api.budget.counts["local"] = 60
        assert client.get("/api/health").status_code == 429


@pytest.mark.parametrize(
    ("code", "encoding", "size"),
    [(302, "identity", 1), (200, "gzip", 1), (200, "identity", transport.LIMIT + 1)],
)
def test_response_limits(
    monkeypatch: pytest.MonkeyPatch, code: int, encoding: str, size: int
) -> None:
    from email.message import Message
    from email.utils import format_datetime

    class Fake:
        status = code
        headers = Message()
        headers["Date"] = format_datetime(datetime.now(UTC))
        headers["Content-Type"] = "application/json"
        headers["Content-Encoding"] = encoding

        def read(self, n: int) -> bytes:
            return bytes(size)

    monkeypatch.setattr(transport.PinnedConnection, "request", lambda *a, **k: None)
    monkeypatch.setattr(transport.PinnedConnection, "getresponse", lambda self: Fake())
    with pytest.raises(ValueError):
        transport.fetch("ubank", "summary")
