import catalog from "../../shared/catalog.json";
export { catalog };
export type Provider = (typeof catalog)[number];
export const statuses = [
  "Operational",
  "Degraded Performance",
  "Service Outage",
  "Scheduled Maintenance",
  "Unknown",
] as const;
export type Status = (typeof statuses)[number];
export const categories = [...new Set(catalog.map((s) => s.category))].sort();
export type Incident = {
  key: string;
  title: string;
  stage: string;
  kind: "incident" | "maintenance";
  started: string;
  published: string;
  observed: string;
  resolved: string | null;
  planned_end: string | null;
  components: string[];
  timeline: { stage: string; at: string }[];
  locations: string[];
  restoration: string | null;
  alternatives: string[];
  outage_start: string | null;
  outage_end: string | null;
};
export type Report = {
  slug: string;
  status: Status;
  components: { name: string; status: Status }[];
  evidence: string;
  observed: string | null;
  expires: string | null;
  published: string | null;
  events: Incident[];
  history: Incident[];
  truncated: boolean;
};
export type Service = Provider & Report;
export type Overview = { generated: string; reports: Report[] };
export const zones = [
  "Sydney",
  "Melbourne",
  "Brisbane",
  "Adelaide",
  "Perth",
  "Darwin",
  "Hobart",
  "Broken_Hill",
  "Eucla",
  "Lord_Howe",
  "Lindeman",
];
export const states = {
  WA: "Western Australia",
  NT: "Northern Territory",
  SA: "South Australia",
  QLD: "Queensland",
  NSW: "New South Wales",
  VIC: "Victoria",
  TAS: "Tasmania",
  ACT: "Australian Capital Territory",
};
export type State = keyof typeof states;
export const day = 86400000;
export function stamp(at: string | null, zone: string, short = false) {
  if (!at) return "Unverified";
  return new Intl.DateTimeFormat("en-AU", {
    timeZone: zone === "local" ? undefined : "Australia/" + zone,
    ...(!short && { day: "2-digit", month: "2-digit", year: "numeric" }),
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(at));
}
export function merge(data: Overview | null, now: number): Service[] {
  return catalog.map((p) => {
    const r = data?.reports.find((item) => item.slug === p.slug);
    const fresh =
      r?.expires &&
      r.observed &&
      Date.parse(r.observed) <= now &&
      now < Date.parse(r.expires);
    const blank: Report = {
      slug: p.slug,
      status: "Unknown",
      components: [],
      evidence: "No verified observation available",
      observed: null,
      published: null,
      expires: null,
      events: [],
      history: [],
      truncated: false,
    };
    if (!r) return { ...p, ...blank };
    return {
      ...r,
      ...p,
      ...(!fresh
        ? {
            status: "Unknown" as const,
            events: [],
            components: r.components.map((c) => ({
              ...c,
              status: "Unknown" as const,
            })),
            evidence: r.observed ? "Last check has expired" : r.evidence,
          }
        : {}),
    };
  });
}
export function matchService(s: Service, q: string) {
  return [
    s.name,
    s.category,
    s.services,
    s.scope,
    ...s.components.map((c) => c.name),
  ].some((t) => t.toLowerCase().includes(q.trim().toLowerCase()));
}
export const regions = Object.keys(states) as State[];
export type Place = { name: string; code: string; region: State };
export function lookup(places: string, q: string): Place[] {
  const term = q.trim().toLowerCase();
  if (term.length < 2 || !places) return [];
  return places
    .split("\n")
    .filter(
      (l) =>
        l.startsWith(term) || l.split("\t")[1]?.toLowerCase().startsWith(term),
    )
    .slice(0, 10)
    .map((l) => {
      const [code, name, region] = l.split("\t");
      return { code, name, region: region as State };
    });
}
export function matchesRegion(e: Incident, region: State | "") {
  return !region || e.locations.includes(region);
}
export function regionalText(place: Place) {
  return (
    place.name +
    " " +
    place.code +
    " · " +
    states[place.region] +
    " reports. Local impact is unconfirmed."
  );
}
export function measures(events: Incident[], now: number, days: number) {
  const sample = events.filter(
    (e) =>
      e.kind === "incident" &&
      e.resolved &&
      Date.parse(e.started) >= now - days * day &&
      Date.parse(e.resolved) <= now,
  );
  const ranges = sample
    .flatMap((e) =>
      e.outage_start && e.outage_end
        ? [[Date.parse(e.outage_start), Date.parse(e.outage_end)]]
        : [],
    )
    .filter(([a, b]) => b >= a && b <= now)
    .sort((a, b) => a[0] - b[0]);
  let last = 0,
    total = 0;
  for (const [start, end] of ranges) {
    total += Math.max(0, end - Math.max(start, last));
    last = Math.max(last, end);
  }
  return {
    count: sample.length,
    down: ranges.length ? total : null,
    mean: ranges.length
      ? ranges.reduce((sum, [a, b]) => sum + b - a, 0) / ranges.length
      : null,
    trend: Array.from(
      { length: 6 },
      (_, i) =>
        sample.filter((e) => {
          const age = now - Date.parse(e.started);
          return (
            age >= 0 &&
            Math.min(5, Math.floor(age / ((days * day) / 6))) === 5 - i
          );
        }).length,
    ),
  };
}
export function duration(ms: number | null) {
  if (ms === null) return "Unavailable";
  const minutes = Math.round(ms / 60000);
  return Math.floor(minutes / 60) + " h " + (minutes % 60) + " min";
}
