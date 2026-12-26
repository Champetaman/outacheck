# Architecture

Static Next.js App Router output, self-hosted fonts and browser-side filtering keep location queries on the device. Caddy serves the build with a hash-based script policy and proxies only fixed API routes to FastAPI. Cloudflare supplies an approximate country at the edge when enabled. No account, cookies, client writes or administrative UI.

## Country paths

Caddy redirects the root and recognised unprefixed pages using an allowlist generated from frontend/lib/routes.ts. A CF-IPCountry value can select a fixed local path only. Redirects that depend on the visitor are temporary and marked private, no-store. Missing, unknown and Tor codes lead to /global. Queries survive a redirect. The country selector changes the URL without storing a preference. Explicit country links override detection. Old unprefixed links for Australian-only services always resolve under /au.

Next.js exports two sets of pages. The Australian set includes every service. The global set includes only global services. Caddy maps each other recognised country path to the global files without changing the address. After hydration the site reads the path to label the country and prefix internal links. Canonical URLs and the sitemap refer to /au and /global to avoid indexing duplicate content. Script hashes are generated separately for the two exports, with shared error pages covered by both. The API, fonts, scripts, postcode file, sitemap and robots file stay at the root.

## Runtime contracts

- GET /api/v1/status returns generated time and a fixed report per catalogue row. The API includes source URL, market (australia or global), scope, explicit state, structured evidence, observed and published timestamps, expiry, components, current events, sampled history and a truncation marker. Absent dates remain null. Disabled publishers return Unknown without exposing stored records.
- Both frontend/ and backend/ use shared/catalog.json. Only feeds with an in-app status adapter appear in search, category filters or generated service pages. Service pages link to the matching entry in the source guide. The original JSON is available there for attribution. The national overview, map and regional results exclude global feeds.
- The worker and API share the same source selection. The reserved value `all` expands to the approved catalogue in the running image. Empty selection disables polling. Unknown slugs and mixed wildcard lists are rejected. Rebuild both application images on catalogue changes.
- The directory groups results by industry. Customer-facing integration names link to components inside the reporting provider’s page and never create extra feeds. Regional filtering and map colours use only Australian observations. Selecting a service in the map limits the map to that provider. Missing regional evidence stays Unknown.
- GET /api/health checks database access. No cross-origin access is offered. Searches, category and postcode lookups, regional selection, trend bins and downtime interval unions run locally. Only the Australian view requests the locally served index.
- The build enumerates all provider and information routes and generates a CSP from the actual inline Next.js scripts. Caddy serves the output and the matching header file from the same immutable image. No production process interprets JavaScript on a server.
- The frontend retains only theme and display time zone. It checks the API every minute and expires evidence between requests using elapsed time from the last server clock sample. Offline data is labelled and expires on the same schedule.

A single scheduled Python worker contacts reviewed HTTPS endpoints only. It limits concurrent polls to three distinct feeds and runs summary and history batches separately. Each poll gets an independent database session. Worker log writes are serialised. Each adapter validates publisher identity, shape and timestamps before persistence. A transaction appends an observation and upserts incident records by publisher and upstream ID. Only the latest valid summary can attest current conditions. A history import cannot modify that summary. Failed polls do not refresh it. Expiry is enforced by the API and again in the browser.

PostgreSQL is authoritative. The migrator owns the schema, the API reads and the worker has limited DML. UTC timestamps use Australian IANA time zones in /au and the browser time zone elsewhere. SQLite is for isolated tests and local evaluation only. Keep a single worker and API process on a small VPS until traffic warrants shared rate enforcement.
