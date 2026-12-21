export const pages = {
  services: "All services",
  incidents: "Live incidents",
  reliability: "Reliability explorer",
  history: "Incident history",
  methodology: "Methodology and data sources",
  about: "About",
  privacy: "Privacy policy",
  terms: "Terms of use",
  security: "Responsible disclosure",
};
export type Section = keyof typeof pages;

export const origin = "https://outacheck.com";
// ISO 3166-1 alpha-2, plus the commonly used XK code for Kosovo.
export const countries = (
  "ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg " +
  "bh bi bj bl bm bn bo bq br bs bt bv bw by bz ca cc cd cf cg ch ci " +
  "ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg eh " +
  "er es et fi fj fk fm fo fr ga gb gd ge gf gg gh gi gl gm gn gp gq " +
  "gr gs gt gu gw gy hk hm hn hr ht hu id ie il im in io iq ir is it " +
  "je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls " +
  "lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr ms mt mu " +
  "mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg " +
  "ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg " +
  "sh si sj sk sl sm sn so sr ss st sv sx sy sz tc td tf tg th tj tk " +
  "tl tm tn to tr tt tv tw tz ua ug um us uy uz va vc ve vg vi vn vu " +
  "wf ws xk ye yt za zm zw"
).split(" ");

export function countryCode(value: string | undefined) {
  const code = value?.toLowerCase();
  return code && countries.includes(code) ? code : "global";
}

// Countries with identical coverage share an export and canonical URLs.
export const markets = ["au", "global"] as const;
export type Market = (typeof markets)[number];
type Provider = { market: string; slug: string };
export function availableIn(market: string, provider: Provider) {
  return market === "au" || provider.market === "global";
}

export function countryPath(country: string, path: string) {
  return "/" + country + (path === "/" ? "" : path);
}

export function publicPaths(catalog: Provider[]) {
  return markets.flatMap((market) =>
    [
      "/",
      ...Object.keys(pages).map((section) => "/" + section + "/"),
      ...catalog
        .filter((s) => availableIn(market, s))
        .map((s) => "/services/" + s.slug + "/"),
    ].map((path) => countryPath(market, path)),
  );
}
