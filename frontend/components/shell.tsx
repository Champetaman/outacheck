"use client";
import {
  availableIn,
  countries,
  countryCode,
  countryPath,
  type Market,
} from "@/lib/routes";
import { usePathname } from "next/navigation";
import {
  Activity,
  useState,
  useEffect,
  createContext,
  useContext,
  useCallback,
  useRef,
} from "react";
import { Globe, Menu, X, Sun, Moon, Clock3, ChevronDown } from "lucide-react";
import { Button } from "./ui/button";
import { zones, merge, type Overview, type Service, catalog } from "@/lib/data";

function Brand() {
  return (
    <Link href="/" className="brand">
      <svg aria-hidden="true" width="36" height="36" viewBox="0 0 40 40">
        <rect fill="#09233e" width="40" height="40" rx="11" />
        <path
          d="M5 21h7l4-11 7 20 4-11h8"
          fill="none"
          stroke="#55ecc4"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span>outacheck</span>
    </Link>
  );
}
type Context = {
  country: string;
  australian: boolean;
  services: Service[];
  zone: string;
  now: number;
  loading: boolean;
  failed: boolean;
  refresh: () => void;
};
const Monitor = createContext<Context | null>(null);
export function useMonitor() {
  return useContext(Monitor)!;
}
// Aliases such as /nz share the global export. Normal page loads keep the
// requested prefix in the browser without asking Next for non-existent routes.
export function Link({
  href,
  ...props
}: React.ComponentProps<"a"> & { href: string }) {
  const { country } = useMonitor();
  return <a {...props} href={countryPath(country, href)} />;
}

const names = new Intl.DisplayNames("en-AU", { type: "region" });
export function countryName(country: string) {
  return country === "global"
    ? "Global"
    : (names.of(country.toUpperCase()) ?? country.toUpperCase());
}
const options = countries
  .map((code) => ({ code, name: countryName(code) }))
  .sort((a, b) => a.name.localeCompare(b.name, "en-AU"));

function CountryPicker({ path, ready }: { path: string; ready: boolean }) {
  const { country } = useMonitor();
  return (
    <label className="zone country" title={countryName(country)}>
      <Globe size={16} />
      <span>{country === "global" ? "Global" : country.toUpperCase()}</span>
      <ChevronDown size={14} />
      <select
        aria-label="Country or territory"
        value={country}
        onChange={(event) => {
          const next = countryCode(event.target.value);
          const service = catalog.find(
            (s) => path === "/services/" + s.slug + "/",
          );
          const destination =
            service?.market === "australia" && next !== "au"
              ? "/services/"
              : path;
          window.location.assign(countryPath(next, destination));
        }}
      >
        <option value="global">Global</option>
        {ready ? (
          options.map(({ code, name }) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))
        ) : (
          <option value="au">Australia</option>
        )}
      </select>
    </label>
  );
}

const nav = [
  ["", "Overview"],
  ["services", "All services"],
  ["incidents", "Live incidents"],
  ["reliability", "Reliability"],
  ["history", "History"],
];
function social(value: string | undefined, domain: string) {
  if (!value) return null;
  try {
    const u = new URL(value);
    return u.protocol === "https:" &&
      [domain, "www." + domain].includes(u.hostname) &&
      !u.username &&
      !u.password
      ? u.href
      : null;
  } catch {
    return null;
  }
}
const github = social(process.env.NEXT_PUBLIC_GITHUB_URL, "github.com");
const linkedin = social(process.env.NEXT_PUBLIC_LINKEDIN_URL, "linkedin.com");

const footerGroups = [
  {
    title: "Services",
    links: [
      ["/services/", "All services"],
      ["/incidents/", "Live incidents"],
      ["/history/", "Incident history"],
      ["/reliability/", "Reliability"],
    ],
  },
  {
    title: "Data sources",
    links: [
      ["/methodology/#australia", "Australian feeds"],
      ["/methodology/#global", "Global feeds"],
      ["/methodology/#locations", "Map and postcodes"],
    ],
  },
  {
    title: "How it works",
    links: [
      ["/methodology/#labels", "Status labels"],
      ["/methodology/#freshness", "Update times"],
      ["/methodology/#coverage", "Coverage limits"],
    ],
  },
  {
    title: "Project",
    links: [
      ["/about/", "About"],
      ["/privacy/", "Privacy policy"],
      ["/terms/", "Terms of use"],
      ["/security/", "Responsible disclosure"],
    ],
  },
];

function Footer({ path }: { path: string }) {
  const { australian } = useMonitor();
  return (
    <footer>
      <svg
        className="watermark"
        viewBox="0 0 480 320"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="22"
        strokeLinejoin="round"
      >
        <path d="M0 172h144L196 29l91 260 52-143h141" />
      </svg>
      <div className="wrap foot">
        <div className="mission">
          <Brand />
          <p>
            Independent service updates drawn from official provider reports.
          </p>
        </div>
        <nav aria-label="Footer">
          {footerGroups.map(({ title, links }) => (
            <div key={title}>
              <h2>{title}</h2>
              <ul>
                {links
                  .filter(
                    ([url]) =>
                      australian ||
                      ![
                        "/methodology/#australia",
                        "/methodology/#locations",
                      ].includes(url),
                  )
                  .map(([url, label]) => (
                    <li key={url}>
                      <Link
                        href={url}
                        aria-current={path === url ? "page" : undefined}
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </nav>
        <p className="credit">
          Built in Melbourne by{" "}
          <a rel="noreferrer" href="https://www.camilooviedo.com/">
            Camilo Oviedo
          </a>{" "}
          with the help of AI. Your searches stay on this device. We use{" "}
          <Link href="/privacy/">no cookies</Link>.
          {github && (
            <>
              {" "}
              ·{" "}
              <a rel="noreferrer" href={github}>
                GitHub
              </a>
            </>
          )}
          {linkedin && (
            <>
              {" "}
              ·{" "}
              <a rel="noreferrer" href={linkedin}>
                LinkedIn
              </a>
            </>
          )}
        </p>
      </div>
    </footer>
  );
}

export function Shell({
  children,
  market,
  missing = false,
}: {
  children: React.ReactNode;
  market: Market;
  missing?: boolean;
}) {
  const australian = market === "au";
  const [country, setCountry] = useState<string | null>(null);
  const [zone, setZone] = useState("Sydney");
  const [dark, setDark] = useState(false);
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(0);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();
  const path = missing ? "/" : "/" + pathname.split("/").slice(2).join("/");
  const menu = useRef<HTMLButtonElement>(null);
  const mainNav = useRef<HTMLElement>(null);
  useEffect(() => {
    if (open) mainNav.current?.querySelector("a")?.focus();
  }, [open]);
  const monitor =
    !missing &&
    (["/", "/services/", "/incidents/", "/reliability/", "/history/"].includes(
      path,
    ) ||
      path.startsWith("/services/"));
  const clock = useRef({
    base: 0,
    wall: 0,
    start: 0,
    deadlines: [] as number[],
  });
  const [attempt, setAttempt] = useState(0);
  const refresh = useCallback(() => setAttempt((n) => n + 1), []);
  useEffect(() => {
    const saved =
      localStorage.getItem("outacheck-zone") ||
      Intl.DateTimeFormat().resolvedOptions().timeZone.split("/")[1];
    const mode = localStorage.getItem("outacheck-mode");
    const id = window.setTimeout(() => {
      setCountry(countryCode(window.location.pathname.split("/")[1]));
      setZone(zones.includes(saved) ? saved : "Sydney");
      setDark(
        mode
          ? mode === "dark"
          : matchMedia("(prefers-color-scheme:dark)").matches,
      );
    }, 0);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  useEffect(() => {
    const controller = new AbortController();
    // Preserve the server clock across retries. Only re-render between polls
    // when an observation can expire, including after a suspended tab resumes.
    let timer: number;
    const tick = () => {
      window.clearTimeout(timer);
      const { base, wall, start, deadlines } = clock.current;
      if (!base) return;
      const time =
        base + Math.max(Date.now() - wall, performance.now() - start);
      setNow(time);
      const next = deadlines.find((at) => at > time);
      if (next) timer = window.setTimeout(tick, Math.min(next - time, 60000));
    };
    const load = async () => {
      setLoading(true);
      try {
        const response = await fetch("/api/v1/status", {
          cache: "no-store",
          credentials: "omit",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(10000),
          ]),
        });
        if (!response.ok) throw Error();
        const result: Overview = await response.json();
        if (
          !Number.isFinite(Date.parse(result.generated)) ||
          result.reports.length !== catalog.length
        )
          throw Error();
        if (controller.signal.aborted) return;
        clock.current = {
          base: Date.parse(result.generated),
          start: performance.now(),
          wall: Date.now(),
          deadlines: result.reports
            .flatMap((s) => (s.expires ? [Date.parse(s.expires)] : []))
            .sort((a, b) => a - b),
        };
        setOverview(result);
        setFailed(false);
        tick();
      } catch {
        if (!controller.signal.aborted) {
          setFailed(true);
          tick();
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    const init = window.setTimeout(() => {
      tick();
      if (monitor) void load();
    }, 0);
    const poll = monitor ? window.setInterval(load, 60000) : undefined;
    const focus = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener("visibilitychange", focus);
    return () => {
      controller.abort();
      clearTimeout(init);
      clearTimeout(timer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", focus);
    };
  }, [attempt, monitor]);
  const services = merge(overview, now).filter((s) => availableIn(market, s));
  return (
    <Monitor.Provider
      value={{
        country: country ?? market,
        australian,
        services,
        zone: australian ? zone : "local",
        now,
        failed,
        loading,
        refresh,
      }}
    >
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header
        onKeyDown={(e) => {
          if (open && e.key === "Escape") {
            setOpen(false);
            menu.current?.focus();
          }
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
      >
        <div className="wrap bar">
          <Brand />
          <nav
            ref={mainNav}
            aria-label="Main"
            id="main-menu"
            className={open ? "opened" : ""}
          >
            {nav.map(([url, label]) => (
              <Link
                key={url}
                href={url ? "/" + url + "/" : "/"}
                aria-current={path.split("/")[1] === url ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <CountryPicker path={path} ready={country !== null} />
            {australian && (
              <label className="zone">
                <Clock3 size={16} />
                <span>{zone.replace("_", " ")}</span>
                <ChevronDown size={14} />
                <select
                  aria-label="Australian time zone"
                  value={zone}
                  onChange={(e) => {
                    setZone(e.target.value);
                    localStorage.setItem("outacheck-zone", e.target.value);
                  }}
                >
                  {zones.map((z) => (
                    <option value={z} key={z}>
                      {z.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <Button
              size="icon"
              variant="ghost"
              aria-label={dark ? "Use light mode" : "Use dark mode"}
              onClick={() => {
                setDark(!dark);
                localStorage.setItem("outacheck-mode", dark ? "light" : "dark");
              }}
            >
              {dark ? <Sun size={20} /> : <Moon size={19} />}
            </Button>
            <Button
              ref={menu}
              className="menu"
              variant="ghost"
              size="icon"
              aria-expanded={open}
              aria-controls="main-menu"
              aria-label="Main menu"
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </Button>
          </div>
        </div>
      </header>
      <main className="wrap" id="main">
        {/* Separate hydration lets the header respond while results and footer links initialise. */}
        <Activity mode="visible">{children}</Activity>
      </main>
      <Activity mode="visible">
        <Footer path={path} />
      </Activity>
    </Monitor.Provider>
  );
}
