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
  HeartPulse,
  ArrowDownWideNarrow,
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
import { Mark } from "./mark";
import {
  cities,
  connections,
  here,
  isLocal,
  matchedConnection,
  games,
  gameParts,
  regionalParts,
  regionalReading,
  resultStatus,
  severity,
} from "@/lib/coverage";
import { Skyline } from "./skyline";
import { Button } from "./ui/button";

type Entry = { s: Service; e: Incident };
const href = (s: Service) => "/services/" + s.slug + "/";
const source = (s: Service) => "https://" + s.host;
const icons = [CheckCircle2, TriangleAlert, CircleX, Wrench, CircleHelp];
const labels = ["Operational", "Degraded", "Outage", "Maintenance", "Unknown"];
const orders: Record<string, string> = {
  priority: "Featured",
  industry: "By industry",
  name: "Name A–Z",
  status: "Disruptions first",
  recent: "Last checked",
};
const categoryIcons: Record<string, typeof Radio> = {
  Accounting: Landmark,
  Gaming: Play,
  "Media and Streaming": Radio,
  "Property and Conveyancing": Building2,
  "Banking and Payments": Landmark,
  "Telecommunications and Internet": Radio,
  "Government Services": Building2,
  "Supermarkets and Retail": ShoppingBag,
  Entertainment: Play,
  "Health and Care": HeartPulse,
};
function Badge({ status }: { status: Status }) {
  const i = statuses.indexOf(status);
  return (
    <span className={"badge state" + i}>
      <i />
      {status}
    </span>
  );
}
function Refresh({ reports }: { reports?: Service[] }) {
  const { services, zone, loading, failed, refresh } = useMonitor();
  const last = (reports ?? services)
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
  counted,
  region,
  scope,
}: {
  selected: string;
  select: (v: string) => void;
  counted: Service[];
  region: State | "";
  scope: string;
}) {
  const { australian } = useMonitor();
  const globalOnly = !australian || scope === "global";
  const combined = australian && !region && !scope;
  const localCount = counted.filter((s) => s.market === "australia").length;
  const heading =
    region || (globalOnly ? "Global" : combined ? "Service" : "National");
  return (
    <section className="summary" aria-labelledby="overview">
      <div className="heading">
        <h2 id="overview">{heading} overview</h2>
        <Refresh reports={counted} />
      </div>
      <div className="counts">
        {statuses.map((status, i) => {
          const Icon = icons[i];
          const matching = counted.filter((s) => s.status === status);
          const au = matching.filter((s) => s.market === "australia").length;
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
              <strong>{matching.length}</strong>
              <span>
                {labels[i]}
                {combined && (
                  <small className="market-counts">
                    <span>{au} AU</span>{" "}
                    <span>{matching.length - au} global</span>
                  </small>
                )}
              </span>
            </button>
          );
        })}
      </div>
      <p className="coverage">
        {combined
          ? localCount +
            " Australian and " +
            (counted.length - localCount) +
            " global feeds. Global reports can include disruptions overseas."
          : globalOnly
            ? "Global reports can include disruptions overseas."
            : region
              ? "Only reports covering " +
                states[region] +
                " count. Some providers group several regions."
              : "Australian feeds only."}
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
  const matches = services.filter(
    (s) => matchService(s, search) || matchedConnection(s, search),
  );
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
            .map((s) => {
              const connection = matchedConnection(s, search);
              return (
                <Link
                  key={s.slug}
                  href={href(s) + (connection ? "#" + connection.key : "")}
                >
                  <Mark
                    slug={connection?.key ?? s.slug}
                    name={connection?.label ?? s.name}
                  />
                  <span>
                    {connection?.label ?? s.name}
                    {connection && <small>Via {s.name}</small>}
                  </span>
                  {s.market === "global" && <small>Global</small>}
                  <ChevronRight size={16} />
                </Link>
              );
            })}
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
  reset,
  home,
  order,
  query,
  region,
}: {
  services: Service[];
  page: number;
  setPage: (v: number) => void;
  reset: () => void;
  home: boolean;
  order: string;
  query: string;
  region: State | "";
}) {
  const { zone } = useMonitor();
  const perPage = 6;
  const rows = services.toSorted((a, b) => {
    let diff = 0;
    if (order === "priority") diff = rank(a) - rank(b);
    if (order === "status")
      diff = severity.indexOf(a.status) - severity.indexOf(b.status);
    if (order === "recent")
      diff =
        (Date.parse(b.observed ?? "") || 0) -
        (Date.parse(a.observed ?? "") || 0);
    if (order === "industry")
      diff = a.category.localeCompare(b.category, "en-AU");
    return diff || a.name.localeCompare(b.name, "en-AU");
  });
  const pages = Math.ceil(rows.length / perPage);
  const current = Math.max(0, Math.min(page, pages - 1));
  const start = home ? current * perPage : 0;
  const visible = home ? rows.slice(start, start + perPage) : rows;
  function row(s: Service) {
    const connection = matchedConnection(s, query);
    const parts = region ? regionalParts(s, region) : [];
    return (
      <Link
        key={s.slug}
        href={href(s) + (connection ? "#" + connection.key : "")}
        className="provider"
      >
        <div className="entity">
          <Mark
            slug={connection?.key ?? s.slug}
            name={connection?.label ?? s.name}
          />
          <div>
            <strong>{connection?.label ?? s.name}</strong>
            <small>
              {region && parts.length ? (
                <span>
                  {s.slug === "genisys"
                    ? parts[0].name.split(" · ")[1].split(" - ")[0]
                    : region}{" "}
                  ·{" "}
                  {parts.length === 1
                    ? "1 component"
                    : parts.length + " components"}
                </span>
              ) : connection ? (
                "Via " + s.name
              ) : order === "industry" ? (
                <span className="service-scope">{s.scope}</span>
              ) : (
                <span className="category-name">{s.category}</span>
              )}
              {s.market === "global" && <span className="scope">Global</span>}
            </small>
          </div>
        </div>
        <Badge status={s.status} />
        <span className="verified" title={stamp(s.observed, zone)}>
          {stamp(s.observed, zone, s.evidence !== "Last check has expired")}
        </span>
        <ChevronRight size={17} />
        {parts.length > 0 && (
          <ul className="regional-parts">
            {parts.map((part) => {
              const [group, leaf] = part.name.split(" · ");
              const label =
                s.slug === "pexa"
                  ? group === "Stamp Duty Services"
                    ? "Stamp duty"
                    : "Workspace and lodgement"
                  : s.slug === "ix-australia"
                    ? "Internet exchange"
                    : leaf.replace(/^.*? - /, "");
              return (
                <li key={part.name}>
                  <span>{label}</span>
                  <Badge status={part.status} />
                </li>
              );
            })}
          </ul>
        )}
      </Link>
    );
  }
  const grouped = order === "industry" && !home;
  return (
    <section className="directory">
      <div className="heading">
        <h2>Service directory</h2>
        <span className="result-total" aria-live="polite">
          {rows.length} {rows.length === 1 ? "service" : "services"}
        </span>
      </div>
      <div className="panel">
        <div className="provider head">
          <span>Provider</span>
          <span>{region ? region + " status" : "Status"}</span>
          <span>Last verified</span>
        </div>
        {grouped
          ? [...new Set(rows.map((s) => s.category))].map((category) => {
              const group = rows.filter((s) => s.category === category);
              const Icon = categoryIcons[category] ?? Globe;
              return (
                <details className="industry" key={category} open>
                  <summary>
                    <Icon size={17} aria-hidden="true" />
                    <h3>{category}</h3>
                    <span>{group.length}</span>
                    <ChevronDown size={16} aria-hidden="true" />
                  </summary>
                  {group.map(row)}
                </details>
              );
            })
          : visible.map(row)}
        {!rows.length && (
          <div className="empty">
            {region
              ? "No matching service has a current component or notice for " +
                region +
                ". "
              : "No services match these filters. "}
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
              {grouped
                ? "Select an industry to fold its list."
                : "End of results"}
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
  NSW: [281, 194],
  VIC: [259, 238],
  ACT: [334, 219],
  TAS: [279, 285],
};
function RegionPicker({
  region,
  select,
  place,
  pick,
}: {
  region: State | "";
  select: (s: State | "") => void;
  place: Place | null;
  pick: (p: Place) => void;
}) {
  const value = place ? place.name + "|" + place.region : region;
  return (
    <label className="filter">
      <MapPin size={15} />
      <span>
        {place
          ? place.name + ", " + place.region
          : region
            ? states[region]
            : "All cities and states"}
      </span>
      <ChevronDown size={14} />
      <select
        aria-label="Filter by state or territory, city or suburb"
        value={value}
        onChange={(e) => {
          const city = cities.find(
            ([name, r]) => name + "|" + r === e.target.value,
          );
          if (city) pick({ name: city[0], region: city[1], code: city[2] });
          else select(e.target.value as State | "");
        }}
      >
        <option value="">All cities and states</option>
        <optgroup label="Capital cities">
          {cities.map(([name, r]) => (
            <option key={name} value={name + "|" + r}>
              {name}, {r}
            </option>
          ))}
        </optgroup>
        {place &&
          !cities.some(
            ([name, r]) => name === place.name && r === place.region,
          ) && (
            <option value={value}>
              {place.name}, {place.region}
            </option>
          )}
        <optgroup label="States and territories">
          {regions
            .toSorted((a, b) => states[a].localeCompare(states[b], "en-AU"))
            .map((r) => (
              <option key={r} value={r}>
                {states[r]}
              </option>
            ))}
        </optgroup>
      </select>
    </label>
  );
}

function OutageMap({
  services,
  region,
  select,
}: {
  services: Service[];
  region: State | "";
  select: (s: State | "") => void;
}) {
  const [chosen, choose] = useState("");
  const options = services
    .filter((s) => s.market === "australia")
    .sort((a, b) => a.name.localeCompare(b.name, "en-AU"));
  const provider = options.find((s) => s.slug === chosen);
  const selected = provider ? [provider] : options;
  const readings = regions.map((r) => ({ r, ...regionalReading(selected, r) }));
  const count = readings.filter((d) => d.hasEvidence).length;
  const area = readings.find((d) => d.r === region);
  return (
    <section className="map">
      <div className="heading">
        <h2>Outage map</h2>
        <label className="filter">
          <span>{provider?.name ?? "All matches"}</span>
          <ChevronDown size={14} />
          <select
            aria-label="Map service"
            value={provider?.slug ?? ""}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">All matching Australian services</option>
            {options.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="panel">
        <svg
          viewBox="-35 -4 418 318"
          role="group"
          aria-label="Regional status by state and territory"
        >
          {readings.map(({ r, status, reports, hasEvidence }) => {
            const [x, y] = positions[r];
            const toggle = () => select(region === r ? "" : r);
            const description =
              states[r] + ": " + (hasEvidence ? status : "No regional data");
            const i = statuses.indexOf(status);
            const Icon = icons[i];
            return (
              <g
                key={r}
                className={"state" + i}
                tabIndex={0}
                role="button"
                aria-label={
                  r +
                  " " +
                  reports +
                  (reports === 1 ? " report, " : " reports, ") +
                  description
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
                <title>{description}</title>
                <path d={boundaries[r]} />
                {r === "ACT" && (
                  <line
                    x1="297"
                    y1="213"
                    x2="312"
                    y2="217"
                    stroke="currentColor"
                  />
                )}
                <rect
                  x={x - 19}
                  y={y - 22}
                  width="38"
                  height="38"
                  fill="transparent"
                />
                <text aria-hidden="true" x={x} y={y + 5}>
                  {r}
                </text>
                {hasEvidence && (
                  <Icon
                    x={
                      r === "TAS" || r === "VIC" || r === "NSW" ? x - 37 : x - 9
                    }
                    y={
                      r === "TAS" || r === "VIC" || r === "NSW" ? y - 9 : y - 26
                    }
                    size={18}
                    strokeWidth={2.5}
                    color="var(--tone)"
                    aria-hidden="true"
                  />
                )}
              </g>
            );
          })}
        </svg>
        <ul className="legend" aria-label="Map key">
          {labels.map((label, i) => (
            <li key={label} className={"state" + i}>
              <i />
              {label}
            </li>
          ))}
        </ul>
        <div className="bottom">
          <span>
            {area
              ? area.r +
                " · " +
                (area.hasEvidence ? area.status : "No regional data")
              : count
                ? count + " of 8 regions reporting"
                : "No current data"}
          </span>
          <Link href="/methodology/#locations">Map coverage</Link>
        </div>
      </div>
      <p className="coverage">
        Only regional services, components and current notices count. Grey means
        unknown or no local evidence.
      </p>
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
                  <td>
                    {s.current_only
                      ? "Current only"
                      : s.history.length
                        ? m.count
                        : "No records"}
                  </td>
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
  const [scope, setScope] = useState("");
  const [order, setOrder] = useState(home ? "priority" : "industry");
  const select = (r: State | "") => {
    setPlace(null);
    setPage(0);
    setRegion(r);
    if (r && scope === "global") setScope("");
  };
  function pick(p: Place) {
    select(p.region);
    setPlace(p);
  }
  const clear = () => {
    select("");
    setStatus("");
    setQuery("");
    setCategory("");
    setScope("");
    setOrder(home ? "priority" : "industry");
  };
  const candidates = services.filter(
    (s) =>
      (!category || s.category === category) && (!scope || s.market === scope),
  );
  const matching = candidates.filter(
    (s) => matchService(s, query) || matchedConnection(s, query),
  );
  // Count the same results we display, before applying the status button itself.
  const counted = matching.flatMap((s) => {
    if (!region) return [{ ...s, status: resultStatus(s, query) }];
    if (!isLocal(s, region, place?.name) || matchedConnection(s, query))
      return [];
    return [{ ...s, status: regionalReading([s], region, place?.name).status }];
  });
  const localServices = counted.filter((s) => !status || s.status === status);
  const relevant = status
    ? candidates.filter((s) => localServices.some((row) => row.slug === s.slug))
    : candidates;
  const matches = status
    ? matching.filter((s) => relevant.includes(s))
    : matching;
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
  const local = ({ e, s }: Entry) => here(e, s, region, place?.name);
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
            }}
            pick={(p) => {
              setQuery("");
              pick(p);
            }}
          />
        </div>
        {home ? (
          <Skyline />
        ) : (
          australian &&
          !directory && (
            <RegionPicker
              region={region}
              select={select}
              pick={pick}
              place={place}
            />
          )
        )}
      </div>
      <p className="warning" role={failed ? "alert" : "status"}>
        {failed
          ? "Refresh failed. Use the refresh button to try again."
          : services.every((s) => s.evidence === "Live checks are not enabled")
            ? "Live checks are off. Status stays Unknown until verified."
            : loading && !services.some((s) => s.observed)
              ? "Checking provider reports. Unverified services show Unknown."
              : "Unknown means the reports are missing, expired or conflicting."}{" "}
        <Link className="link" href="/methodology/#freshness">
          How checks work
        </Link>
      </p>
      {directory ? (
        <Summary
          counted={counted}
          scope={scope}
          region={region}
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
        {directory && (
          <div
            className="tools"
            role="group"
            aria-label="Filter and sort services"
          >
            <label className="filter">
              <SlidersHorizontal size={15} />
              <span>{category || "All industries"}</span>
              <ChevronDown size={14} />
              <select
                aria-label="Service category or industry"
                value={category}
                onChange={(e) => {
                  setPage(0);
                  setCategory(e.target.value);
                }}
              >
                <option value="">All industries</option>
                {[...new Set(services.map((s) => s.category))]
                  .sort()
                  .map((c) => (
                    <option key={c}>{c}</option>
                  ))}
              </select>
            </label>
            {australian && (
              <>
                <RegionPicker
                  region={region}
                  select={select}
                  place={place}
                  pick={pick}
                />
                <label className="filter">
                  <Globe size={15} />
                  <span>
                    {scope === "global"
                      ? "Global only"
                      : scope === "australia"
                        ? "Australian only"
                        : "All coverage"}
                  </span>
                  <ChevronDown size={14} />
                  <select
                    aria-label="Feed coverage"
                    value={scope}
                    onChange={(e) => {
                      select("");
                      setScope(e.target.value);
                      setStatus("");
                    }}
                  >
                    <option value="">All coverage</option>
                    <option value="australia">Australian only</option>
                    <option value="global">Global only</option>
                  </select>
                </label>
              </>
            )}
            <label className="filter">
              <ArrowDownWideNarrow size={15} />
              <span>{orders[order]}</span>
              <ChevronDown size={14} />
              <select
                aria-label="Sort services"
                value={order}
                onChange={(e) => {
                  setPage(0);
                  setOrder(e.target.value);
                }}
              >
                {Object.entries(orders)
                  .filter(
                    ([value]) => value !== (home ? "industry" : "priority"),
                  )
                  .map(([value, label]) => (
                    <option value={value} key={value}>
                      {label}
                    </option>
                  ))}
              </select>
            </label>
          </div>
        )}
        {(place || region || query || status || category || scope) && (
          <div className="applied">
            <span>
              {[
                query,
                status,
                category,
                scope === "global"
                  ? "Global feeds"
                  : scope
                    ? "Australian feeds"
                    : "",
                place
                  ? regionalText(place)
                  : region
                    ? states[region] + " reports"
                    : "",
                region && directory
                  ? "Open a service for its full report."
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
                services={localServices}
                reset={clear}
                home={home}
                order={order}
                region={region}
                query={query}
              />
            </Activity>
            {australian && scope !== "global" && (
              <OutageMap
                key={[scope, category, query, status].join("|")}
                region={region}
                select={select}
                services={matches}
              />
            )}
          </div>
        )}
        {section === "reliability" ? (
          <Activity mode="visible">
            <Compare
              services={matches.filter(
                (s) => !region || history.some((entry) => entry.s === s),
              )}
              history={history}
            />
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
  const connected = connections.filter((entry) => entry.slug === slug);
  const products = games
    .filter((game) => game.slug === slug)
    .map((game) => ({ ...game, parts: gameParts(s, game.label) }));
  const parts = s.components.filter(
    (c) =>
      !connected.some((entry) => entry.component === c.name) &&
      !products.some((game) => game.parts.includes(c)),
  );
  return (
    <article className="detail">
      <Link href="/services/" className="link">
        <ArrowLeft size={16} />
        All services
      </Link>
      <div className="heading">
        <div className="entity">
          <Mark slug={s.slug} name={s.name} />
          <h1>{s.name}</h1>
          <Badge status={s.status} />
        </div>
        <Refresh reports={[s]} />
      </div>
      <p>
        {s.scope} · {s.services}
      </p>
      <p role={failed ? "alert" : undefined}>
        {failed ? "Refresh failed. " : ""}
        {s.status === "Operational" && s.components.length > 1
          ? "All " +
            s.components.length +
            " reported components are operational"
          : s.status === "Operational"
            ? "The reported component is operational"
            : s.evidence}
        .{s.observed && <> Last verified {stamp(s.observed, zone)}.</>}
        {s.published && <> Provider update {stamp(s.published, zone)}.</>}
        {s.status === "Unknown" &&
          events.some(({ e }) => e.kind === "incident") && (
            <>
              {" "}
              <a className="link" href="#incidents">
                View open incidents
              </a>
            </>
          )}
      </p>
      <p className="evidence">
        {s.expires && s.observed && s.evidence !== "Last check has expired"
          ? "Valid until " + stamp(s.expires, zone) + ". "
          : "Checks expire after " + s.freshness / 60 + " minutes. "}
        <Link className="link" href={"/methodology/#" + s.slug}>
          Source and coverage
        </Link>
      </p>
      {connected.length > 0 && (
        <section>
          <h2>Connected services</h2>
          <p>These checks cover the connections reported by {s.name} only.</p>
          <div className="parts">
            {connected.map((entry) => (
              <div key={entry.key} id={entry.key}>
                <span className="component-name">
                  <Mark slug={entry.key} name={entry.label} />
                  {entry.label}
                </span>
                <Badge
                  status={
                    s.components.find((c) => c.name === entry.component)
                      ?.status ?? "Unknown"
                  }
                />
              </div>
            ))}
          </div>
        </section>
      )}
      {products.map((game) => (
        <section key={game.key} id={game.key}>
          <h2>
            {game.label} <Badge status={resultStatus(s, game.label)} />
          </h2>
          <div className="parts">
            {game.parts.map((part) => (
              <div key={part.name}>
                <span>{part.name.slice(game.label.length + 3)}</span>
                <Badge status={part.status} />
              </div>
            ))}
          </div>
          {!game.parts.length && (
            <p>No current component report is available.</p>
          )}
        </section>
      ))}
      {(parts.length > 0 || !connected.length) && <h2>Service components</h2>}
      <div className="parts">
        {parts.map((c, i) => {
          return (
            <div key={i}>
              <span>{c.name}</span>
              <Badge status={c.status} />
            </div>
          );
        })}
      </div>
      {!s.components.length && (
        <p className="empty">No current component report is available.</p>
      )}
      {!s.path && (
        <div className="pair" id="incidents">
          <Events
            type="active"
            entries={events.filter(({ e }) => e.kind === "incident")}
          />
          <Events
            type="work"
            entries={events.filter(({ e }) => e.kind === "maintenance")}
          />
        </div>
      )}
      {s.current_only ? (
        <p className="coverage">
          {s.path
            ? "This report covers current status only. Incident details, maintenance schedules and history are unavailable."
            : "This feed covers current status only. Incident history is unavailable."}
        </p>
      ) : (
        <Events type="resolved" entries={s.history.map((e) => ({ s, e }))} />
      )}
      <p className="note">
        Provider reports cover the service as a whole. Local impact may vary.{" "}
        <Link href="/methodology/#coverage">View coverage</Link>
      </p>
    </article>
  );
}
