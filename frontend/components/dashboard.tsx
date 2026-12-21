"use client";
import { Activity, useState, useEffect, useRef } from "react";
import {
  Search,
  ChevronRight,
  ChevronLeft,
  Landmark,
  Building2,
  ShoppingBag,
  Play,
  Globe,
  ChevronDown,
  ExternalLink,
  RefreshCw,
  MapPin,
  ArrowRight,
  CheckCircle2,
  TriangleAlert,
  CircleX,
  Wrench,
  CircleHelp,
  CalendarClock,
  Activity as ActivityIcon,
  History,
  Radio,
  SlidersHorizontal,
  X,
  ArrowLeft,
} from "lucide-react";
import {
  type Service,
  type State,
  type Incident,
  type Place,
  type Status,
  lookup,
  regionalText,
  matchService,
  matchesRegion,
  stamp,
  statuses,
  states,
  regions,
  measures,
  duration,
} from "@/lib/data";
import { pages, type Section } from "@/lib/routes";
import boundaries from "@/map.json";
import { Link, countryName, useMonitor } from "./shell";
import { Skyline } from "./skyline";
import { Button } from "./ui/button";

type Entry = { s: Service; e: Incident };
const href = (s: Service) => "/services/" + s.slug + "/";
const source = (s: Service) => "https://" + s.host;
const icons = [CheckCircle2, TriangleAlert, CircleX, Wrench, CircleHelp];
const labels = ["Operational", "Degraded", "Outage", "Maintenance", "Unknown"];
const monograms: Record<string, string> = {
  ubank: "u",
  tyro: "ty",
  "optus-sms": "O",
  "next-telecom": "N",
  canva: "C",
  xero: "x",
  "ato-business": "ATO",
  "ato-agents": "ATO",
  "ato-super": "ATO",
};
const categoryIcons: Record<string, typeof Radio> = {
  "Banking and Payments": Landmark,
  "Telecommunications and Internet": Radio,
  "Government Services": Building2,
  "Supermarkets and Retail": ShoppingBag,
  Entertainment: Play,
};
function Mark({ s }: { s: Service }) {
  const key = s.slug;
  const Icon = categoryIcons[s.category] ?? Globe;
  return (
    <span
      className={"mark " + (monograms[key] ? key : "generic")}
      aria-hidden="true"
    >
      {monograms[key] ?? <Icon size={19} />}
    </span>
  );
}
function Badge({ status }: { status: Status }) {
  const i = statuses.indexOf(status);
  return (
    <span className={"badge state" + i}>
      <i />
      {status}
    </span>
  );
}
function Refresh({
  provider,
  national = false,
}: {
  provider?: Service;
  national?: boolean;
}) {
  const { services, zone, loading, failed, refresh } = useMonitor();
  const last = (
    provider
      ? [provider]
      : services.filter((s) => !national || s.market === "australia")
  )
    .flatMap((s) => (s.observed ? [s.observed] : []))
    .sort()
    .at(-1);
  return (
    <div className="refresh">
      <span aria-live="polite">
        {failed
          ? "Refresh failed"
          : last
            ? "Last checked " + stamp(last, zone, true)
            : loading
              ? "Checking sources…"
              : "No recent checks"}
      </span>
      <Button
        variant="ghost"
        size="icon"
        disabled={loading}
        onClick={refresh}
        aria-label="Refresh status"
      >
        <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
      </Button>
    </div>
  );
}
function Summary({
  selected,
  select,
}: {
  selected: string;
  select: (v: string) => void;
}) {
  const { services, australian } = useMonitor();
  const counted = services.filter(
    (s) => !australian || s.market === "australia",
  );
  return (
    <section
      className="summary"
      aria-label={australian ? "Australian feeds" : "Global feeds"}
    >
      <div className="heading">
        <h2>{australian ? "National" : "Global"} overview</h2>
        <Refresh national={australian} />
      </div>
      <div className="counts">
        {statuses.map((status, i) => {
          const Icon = icons[i];
          return (
            <button
              className={"state" + i}
              key={status}
              aria-pressed={selected === status}
              onClick={() => select(status === selected ? "" : status)}
            >
              <span className="indicator">
                <Icon size={21} />
              </span>
              <strong>
                {counted.filter((s) => s.status === status).length}
              </strong>
              <span>{labels[i]}</span>
            </button>
          );
        })}
      </div>
      <p className="coverage">
        {counted.length}{" "}
        {australian
          ? "Australian feeds · Global feeds are excluded."
          : "global feeds · Reports may cover other countries."}
      </p>
    </section>
  );
}
function SearchBox({
  search,
  change,
  pick,
}: {
  search: string;
  change: (v: string) => void;
  pick: (p: Place) => void;
}) {
  const { services, australian } = useMonitor();
  const [show, setShow] = useState(false);
  const [places, setPlaces] = useState("");
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !(e.target instanceof HTMLInputElement) &&
        !e.metaKey &&
        !e.ctrlKey
      ) {
        e.preventDefault();
        field.current?.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  const matches = services.filter((s) => matchService(s, search));
  const placesFound = lookup(places, search);
  const jump = () => {
    setShow(false);
    document.getElementById("results")?.focus();
  };
  return (
    <form
      className="search"
      role="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setShow(false);
      }}
      onSubmit={(e) => {
        e.preventDefault();
        if (!matches.length && placesFound[0]) pick(placesFound[0]);
        jump();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setShow(false);
      }}
    >
      <Search aria-hidden="true" size={21} />
      <input
        ref={field}
        type="search"
        aria-label={
          australian
            ? "Search by organisation, service, suburb or postcode"
            : "Search by organisation or service"
        }
        maxLength={80}
        autoComplete="off"
        placeholder={
          australian ? "Service, suburb or postcode" : "Organisation or service"
        }
        value={search}
        onFocus={() => {
          setShow(true);
          if (australian && !places)
            fetch("/places.tsv", { credentials: "omit" })
              .then((r) => (r.ok ? r.text() : ""))
              .then(setPlaces)
              .catch(() => setPlaces(""));
        }}
        onChange={(e) => {
          change(e.target.value);
          setShow(true);
        }}
      />
      <Button type="submit" aria-label="Search">
        <span>Search</span>
        <ArrowRight size={17} />
      </Button>
      {show && search.trim() && (
        <div className="suggest">
          {matches
            .sort((a, b) => {
              const score = (s: Service) =>
                s.name.toLowerCase().startsWith(search.trim().toLowerCase())
                  ? 0
                  : 1;
              return (
                score(a) - score(b) || a.name.localeCompare(b.name, "en-AU")
              );
            })
            .slice(0, 8)
            .map((s) => (
              <Link key={s.slug} href={href(s)}>
                <Mark s={s} />
                {s.name}
                {s.market === "global" && <small>Global</small>}
                <ChevronRight size={16} />
              </Link>
            ))}
          {placesFound.map((p) => (
            <button
              type="button"
              key={p.name + p.code + p.region}
              onClick={() => {
                pick(p);
                jump();
              }}
            >
              <MapPin size={18} />
              {p.name} {p.region} {p.code}
            </button>
          ))}
          {!matches.length && !placesFound.length && (
            <p>
              No matches. Try{" "}
              {australian ? "a service or another locality" : "another service"}
              .
            </p>
          )}
        </div>
      )}
    </form>
  );
}
const featured = [
  "ubank",
  "tyro",
  "ato-business",
  "next-telecom",
  "optus-sms",
  "canva",
];

function rank(s: Service) {
  if (s.market === "australia") {
    if (s.status === "Service Outage") return -2;
    if (s.status === "Degraded Performance") return -1;
  }
  const index = featured.indexOf(s.slug);
  return index < 0 ? featured.length : index;
}

function Directory({
  services,
  page,
  setPage,
  category,
  setCategory,
  reset,
  home,
}: {
  services: Service[];
  page: number;
  setPage: (v: number) => void;
  category: string;
  setCategory: (s: string) => void;
  reset: () => void;
  home: boolean;
}) {
  const { zone, services: all } = useMonitor();
  const categories = [...new Set(all.map((s) => s.category))].sort();
  const perPage = 6;
  const rows = [...services].sort(
    (a, b) =>
      (home ? rank(a) - rank(b) : 0) || a.name.localeCompare(b.name, "en-AU"),
  );
  const pages = Math.ceil(rows.length / perPage);
  const current = Math.max(0, Math.min(page, pages - 1));
  const start = home ? current * perPage : 0;
  const visible = home ? rows.slice(start, start + perPage) : rows;
  return (
    <section className="directory">
      <div className="heading">
        <h2>Service directory</h2>
        <label className="filter">
          <SlidersHorizontal size={15} />
          <span>{category || "All categories"}</span>
          <ChevronDown size={14} />
          <select
            aria-label="Service category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="panel">
        <div className="provider head">
          <span>Provider</span>
          <span>Status</span>
          <span>Last verified</span>
        </div>
        {visible.map((s) => (
          <Link key={s.slug} href={href(s)} className="provider">
            <div className="entity">
              <Mark s={s} />
              <div>
                <strong>{s.name}</strong>
                <small>
                  <span className="category-name">{s.category}</span>
                  {s.market === "global" && (
                    <span className="scope">Global</span>
                  )}
                </small>
              </div>
            </div>
            <Badge status={s.status} />
            <span className="verified" title={stamp(s.observed, zone)}>
              {stamp(s.observed, zone, s.evidence !== "Last check has expired")}
            </span>
            <ChevronRight size={17} />
          </Link>
        ))}
        {!rows.length && (
          <div className="empty">
            No services match these filters.{" "}
            <button className="link" onClick={reset}>
              Clear filters
            </button>
          </div>
        )}
        <div className="bottom">
          {home && pages > 1 ? (
            <div className="pager">
              <button
                type="button"
                onClick={() => setPage(current - 1)}
                disabled={current === 0}
                aria-label="Previous services"
              >
                <ChevronLeft size={17} />
              </button>
              <span aria-live="polite">
                {start + 1}–{start + visible.length} of {rows.length}
              </span>
              <button
                type="button"
                onClick={() => setPage(current + 1)}
                disabled={current === pages - 1}
                aria-label="Next services"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          ) : (
            <span>
              {rows.length} {rows.length === 1 ? "service" : "services"}
            </span>
          )}
          <Link href={home ? "/services/" : "/methodology/"}>
            {home ? "View all services" : "How we verify status"}
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}
const positions: Record<State, number[]> = {
  NT: [177, 76],
  WA: [79, 141],
  QLD: [261, 114],
  SA: [178, 166],
  NSW: [282, 189],
  VIC: [261, 235],
  ACT: [329, 219],
  TAS: [281, 284],
};
function RegionPicker({
  region,
  select,
}: {
  region: State | "";
  select: (s: State | "") => void;
}) {
  return (
    <label className="filter">
      <MapPin size={15} />
      <span>{region || "Australia"}</span>
      <ChevronDown size={14} />
      <select
        aria-label="Filter by state or territory"
        value={region}
        onChange={(e) => select(e.target.value as State | "")}
      >
        <option value="">Australia</option>
        {regions.map((r) => (
          <option key={r} value={r}>
            {states[r]}
          </option>
        ))}
      </select>
    </label>
  );
}
function OutageMap({
  active,
  region,
  select,
}: {
  active: Entry[];
  region: State | "";
  select: (s: State | "") => void;
}) {
  const { services } = useMonitor();
  const available = services.some(
    (s) =>
      s.market === "australia" &&
      s.observed &&
      s.evidence !== "Last check has expired",
  );
  const count = (r: State | "") =>
    active.filter(({ e }) => matchesRegion(e, r)).length;
  return (
    <section className="map">
      <div className="heading">
        <h2>Outage map</h2>
        <RegionPicker region={region} select={select} />
      </div>
      <div className="panel">
        <svg
          viewBox="-35 -4 418 318"
          role="group"
          aria-label="Open incident reports by state and territory"
        >
          {regions.map((r) => {
            const [x, y] = positions[r];
            const n = count(r);
            const toggle = () => select(region === r ? "" : r);
            return (
              <g
                key={r}
                className={n ? "has-event" : ""}
                tabIndex={0}
                role="button"
                aria-label={
                  r +
                  " " +
                  (available
                    ? n + (n === 1 ? " report, " : " reports, ")
                    : "no current data, ") +
                  states[r]
                }
                aria-pressed={region === r}
                onClick={toggle}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggle();
                  }
                }}
              >
                <path d={boundaries[r]} />
                {r === "ACT" && (
                  <line
                    x1="297"
                    y1="213"
                    x2="314"
                    y2="217"
                    stroke="currentColor"
                  />
                )}
                <rect
                  x={x - 19}
                  y={y - 16}
                  width="38"
                  height="32"
                  fill="transparent"
                />
                <text aria-hidden="true" x={x} y={y + 4}>
                  {r}{" "}
                </text>
                {n > 0 && (
                  <>
                    <circle cx={x} cy={y - 16} r="10" />
                    <text
                      aria-hidden="true"
                      className="quantity"
                      x={x}
                      y={y - 12}
                    >
                      {n}
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
        <div className="bottom">
          <span>
            <i />
            {available ? (
              <>
                {count(region)} open{" "}
                {count(region) === 1 ? "report" : "reports"}
                {region ? " in " + region : ""}
              </>
            ) : (
              "No current data"
            )}
          </span>
          <Link href="/methodology/#locations">Map coverage</Link>
        </div>
      </div>
    </section>
  );
}

function Events({
  type,
  entries,
  compact = false,
}: {
  type: "active" | "work" | "resolved";
  entries: Entry[];
  compact?: boolean;
}) {
  const { zone } = useMonitor();
  const [limit, setLimit] = useState(compact ? 3 : 10);
  const [title, Icon] =
    type === "active"
      ? (["Active disruptions", ActivityIcon] as const)
      : type === "work"
        ? (["Scheduled maintenance", CalendarClock] as const)
        : (["Recently resolved", History] as const);
  const message =
    type === "active"
      ? "No matching active reports. Unverified services may still be affected."
      : type === "work"
        ? "No matching maintenance notices."
        : "No matching resolved reports in the available history.";
  const sorted = entries.toSorted((a, b) =>
    type === "resolved"
      ? Date.parse(b.e.resolved!) - Date.parse(a.e.resolved!)
      : (type === "active" ? -1 : 1) *
        (Date.parse(a.e.started) - Date.parse(b.e.started)),
  );
  return (
    <section className="events">
      <h2>
        <Icon size={20} />
        {title} <small>{entries.length}</small>
      </h2>
      {sorted.slice(0, limit).map(({ s, e }) => (
        <details key={s.slug + e.key}>
          <summary>
            <div>
              <strong>{e.title}</strong>
              <small>
                {s.name} · {s.market === "global" && "Global · "}
                {e.stage} · {stamp(e.resolved || e.started, zone)}
              </small>
            </div>
            <ChevronDown size={17} />
          </summary>
          <div className="event-details">
            <p>
              Started or scheduled for {stamp(e.started, zone)}
              {e.planned_end && " until " + stamp(e.planned_end, zone)}
            </p>
            <p>Components · {e.components.join(", ") || "Unspecified"}</p>
            <p>Regions mentioned · {e.locations.join(", ") || "Unspecified"}</p>
            {!e.resolved && e.kind === "incident" && (
              <>
                <p>
                  Estimated restoration ·{" "}
                  {e.restoration
                    ? stamp(e.restoration, zone)
                    : "No estimate published"}
                </p>
                <p>
                  Verified alternatives ·{" "}
                  {e.alternatives.join(", ") || "None confirmed"}
                </p>
              </>
            )}
            <ol>
              {e.timeline.map((t, i) => (
                <li key={i}>
                  {stamp(t.at, zone)} · {t.stage}
                </li>
              ))}
            </ol>
            <p>
              Updated {stamp(e.published, zone)} · Checked{" "}
              {stamp(e.observed, zone)}
            </p>
            <a rel="noreferrer" href={source(s) + "/incidents/" + e.key}>
              {s.name} report <ExternalLink size={14} />
            </a>
          </div>
        </details>
      ))}
      {!entries.length && <p className="empty">{message}</p>}
      {limit < entries.length && (
        <button className="link" onClick={() => setLimit((n) => n + 10)}>
          Show more reports
        </button>
      )}
    </section>
  );
}

function Compare({
  services,
  history,
}: {
  services: Service[];
  history: Entry[];
}) {
  const { now } = useMonitor();
  const [days, setDays] = useState(90);
  return (
    <section className="compare">
      <div className="heading">
        <h2>Recorded history</h2>
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          aria-label="Comparison period"
        >
          {[30, 90, 180, 365].map((n) => (
            <option key={n} value={n}>
              Last {n} days
            </option>
          ))}
        </select>
      </div>
      <p>
        Resolved reports only. Each trend shows six equal periods, oldest first.
        Provider thresholds and coverage differ. Report duration does not
        establish downtime.
      </p>
      <div
        className="scroll"
        tabIndex={0}
        role="region"
        aria-label="Provider comparisons"
      >
        <table>
          <thead>
            <tr>
              <th>Provider</th>
              <th>Reports</th>
              <th>Recorded downtime</th>
              <th>Mean restoration</th>
              <th>Trend</th>
            </tr>
          </thead>
          <tbody>
            {services.map((s) => {
              const m = measures(
                history.filter((h) => h.s.slug === s.slug).map((h) => h.e),
                now,
                days,
              );
              return (
                <tr key={s.slug}>
                  <th>
                    <Link href={href(s)}>{s.name}</Link>
                    {s.market === "global" && " (global)"}
                    {s.truncated && " (limited)"}
                  </th>
                  <td>{s.history.length ? m.count : "No records"}</td>
                  <td>{duration(m.down)}</td>
                  <td>{duration(m.mean)}</td>
                  <td>
                    {s.history.length ? (
                      <svg
                        role="img"
                        aria-label={m.trend.join(", ") + " reports"}
                        viewBox="0 0 90 30"
                        width="90"
                        height="30"
                      >
                        {m.trend.map((count, i) => {
                          const h = (26 * count) / Math.max(...m.trend, 1);
                          return (
                            <rect
                              key={i}
                              x={i * 15}
                              y={28 - h}
                              height={h + 1}
                              width={11}
                              fill="currentColor"
                            >
                              <title>{count} reports</title>
                            </rect>
                          );
                        })}
                      </svg>
                    ) : (
                      "Unavailable"
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!services.length && (
        <p className="empty">No providers match this search.</p>
      )}
      <Link className="link" href="/methodology/#coverage">
        Reporting thresholds and methodology
      </Link>
    </section>
  );
}

export function Dashboard({ section }: { section?: Section }) {
  const { services, failed, loading, australian, country } = useMonitor();
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState<Place | null>(null);
  const [region, setRegion] = useState<State | "">("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(0);
  const home = !section,
    directory = home || section === "services";
  const select = (r: State | "") => {
    setPlace(null);
    setPage(0);
    setRegion(r);
  };
  const clear = () => {
    select("");
    setStatus("");
    setQuery("");
    setCategory("");
  };
  const relevant = services.filter(
    (s) =>
      (!category || s.category === category) &&
      (!status ||
        ((!australian || s.market === "australia") && s.status === status)) &&
      (!region || s.market === "australia"),
  );
  const matches = relevant.filter((s) => matchService(s, query));
  const entries = (key: "events" | "history") =>
    relevant.flatMap((s) =>
      s[key]
        .filter(
          (e) =>
            matches.includes(s) ||
            e.title.toLowerCase().includes(query.toLowerCase()),
        )
        .map((e) => ({ s, e })),
    );
  const active = entries("events").filter(({ e }) => e.kind === "incident");
  const local = ({ e }: Entry) => matchesRegion(e, region);
  const history = entries("history").filter(local);
  const planned = entries("events")
    .filter(({ e }) => e.kind === "maintenance")
    .filter(local);
  const activeHere = active.filter(local);
  return (
    <>
      <div className={home ? "hero" : "intro"}>
        <div>
          <h1>
            {section
              ? pages[section]
              : australian
                ? "What's working across Australia?"
                : "Global service status"}
          </h1>
          {home && (
            <p>
              {australian
                ? "Check provider reports, current disruptions and planned maintenance in one place."
                : country === "global"
                  ? "Check worldwide provider reports for disruptions and planned maintenance."
                  : "Showing worldwide reports. We don’t have local feeds for " +
                    countryName(country) +
                    "."}
            </p>
          )}
          <SearchBox
            search={query}
            change={(v) => {
              setQuery(v);
              setStatus("");
              select("");
            }}
            pick={(p) => {
              setQuery("");
              setPage(0);
              setPlace(p);
              setRegion(p.region);
            }}
          />
        </div>
        {home ? (
          <Skyline />
        ) : (
          australian && <RegionPicker region={region} select={select} />
        )}
      </div>
      <p className="warning" role={failed ? "alert" : "status"}>
        {failed
          ? "Refresh failed. Use the refresh button to try again."
          : services.every((s) => s.evidence === "Live checks are not enabled")
            ? "Live checks are off. Status stays Unknown until verified."
            : loading && !services.some((s) => s.observed)
              ? "Checking provider reports. Unverified services show Unknown."
              : "Unknown means there’s no verified current status."}{" "}
        <Link className="link" href="/methodology/#freshness">
          How checks work
        </Link>
      </p>
      {directory ? (
        <Summary
          selected={status}
          select={(s) => {
            setPage(0);
            setStatus(s);
          }}
        />
      ) : (
        <Refresh />
      )}
      <div id="results" tabIndex={-1}>
        {(place || region || query || status || category) && (
          <div className="applied">
            <span>
              {[
                query,
                status,
                category,
                place
                  ? regionalText(place)
                  : region
                    ? states[region] + " reports"
                    : "",
                region && directory
                  ? "Feed status covers the provider’s full service area."
                  : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <button className="link" onClick={clear}>
              Clear filters
              <X size={15} />
            </button>
          </div>
        )}
        {directory && (
          <div className="split">
            <Activity mode="visible">
              <Directory
                page={page}
                setPage={setPage}
                services={matches}
                category={category}
                setCategory={(c) => {
                  setPage(0);
                  setCategory(c);
                }}
                reset={clear}
                home={home}
              />
            </Activity>
            {home && australian && (
              <OutageMap
                region={region}
                select={select}
                active={active.filter(({ s }) => s.market === "australia")}
              />
            )}
          </div>
        )}
        {section === "reliability" ? (
          <Activity mode="visible">
            <Compare services={matches} history={history} />
          </Activity>
        ) : (
          <>
            {section !== "history" && (
              <div className="pair">
                <Events
                  type="active"
                  entries={activeHere}
                  compact={directory}
                />
                <Events type="work" entries={planned} compact={directory} />
              </div>
            )}
            {section !== "incidents" && (
              <Events type="resolved" entries={history} compact={directory} />
            )}
          </>
        )}
      </div>
      <p className="note">
        <Radio size={17} /> Official provider reports only. Missing reports do
        not confirm availability.{" "}
        <Link href="/methodology/">Sources and coverage</Link>
      </p>
    </>
  );
}

export function Detail({ slug }: { slug: string }) {
  const { services, zone, failed } = useMonitor();
  const s = services.find((item) => item.slug === slug)!;
  const events = s.events.map((e) => ({ s, e }));
  return (
    <article className="detail">
      <Link href="/services/" className="link">
        <ArrowLeft size={16} />
        All services
      </Link>
      <div className="heading">
        <div className="entity">
          <Mark s={s} />
          <h1>{s.name}</h1>
          <Badge status={s.status} />
        </div>
        <Refresh provider={s} />
      </div>
      <p>
        {s.scope} · {s.services}
      </p>
      <p role={failed ? "alert" : undefined}>
        {failed ? "Refresh failed. " : ""}
        {s.status === "Operational"
          ? "All " +
            s.components.length +
            " reported components are operational"
          : s.evidence}
        .{s.observed && <> Last verified {stamp(s.observed, zone)}.</>}
        {s.published && <> Provider update {stamp(s.published, zone)}.</>}
      </p>
      <p className="evidence">
        {s.expires && s.observed && s.evidence !== "Last check has expired"
          ? "Valid until " + stamp(s.expires, zone) + ". "
          : "Checks expire after " + s.freshness / 60 + " minutes. "}
        <Link
          className="link"

          href={"/methodology/#" + s.slug}
        >
          Source and coverage
        </Link>
      </p>
      <h2>Service components</h2>
      <div className="parts">
        {s.components.map((c, i) => (
          <div key={i}>
            <span>{c.name}</span>
            <Badge status={c.status} />
          </div>
        ))}
      </div>
      {!s.components.length && (
        <p className="empty">No current component report is available.</p>
      )}
      <div className="pair">
        <Events
          type="active"
          entries={events.filter(({ e }) => e.kind === "incident")}
        />
        <Events
          type="work"
          entries={events.filter(({ e }) => e.kind === "maintenance")}
        />
      </div>
      <Events type="resolved" entries={s.history.map((e) => ({ s, e }))} />
      <p className="note">
        Provider reports cover the service as a whole. Local impact may vary.{" "}
        <Link href="/methodology/#coverage">View coverage</Link>
      </p>
    </article>
  );
}
