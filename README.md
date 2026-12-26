# outacheck

[outacheck](https://outacheck.com) is an independent service status monitor. The [Australian directory](http://127.0.0.1:8080/au/services/) groups 55 feeds across 13 industries. Choose a city, suburb or state to narrow regional reports. The map shows a selected provider or all matching Australian feeds. Every listing opens a local service page with evidence, components and any available incident history. The [source guide](http://127.0.0.1:8080/au/methodology/) explains scope and expiry.

For help or to report a security issue privately, email [support@outacheck.com](mailto:support@outacheck.com). Send privacy enquiries to [privacy@outacheck.com](mailto:privacy@outacheck.com).

## Country routing

The public address is `https://outacheck.com`. When the site receives a country from [Cloudflare IP Geolocation](https://developers.cloudflare.com/network/ip-geolocation/), Caddy sends visitors to a lowercase country path. For example, Australia uses `/au`, Colombia uses `/co`, New Zealand uses `/nz` and the United Kingdom uses `/gb`. The [country list](frontend/lib/routes.ts) covers all 249 ISO 3166-1 alpha-2 codes and XK for Kosovo. Missing or unrecognised locations open `/global`.

Choose a country in the header to change views. Direct country links stay in that country, including when opened over a VPN. The [Australian view](http://127.0.0.1:8080/au) includes local and global services, Australian postcodes and a map. The [international view](http://127.0.0.1:8080/co) covers 21 global feeds. It uses the device time zone. Country routing does not add local providers or translations.

## Project layout

- [frontend/](frontend/) contains the static Next.js app, pnpm lockfile, preview and browser tests.
- [backend/](backend/) contains the FastAPI service, worker, migrations, Python tests and uv lockfile.
- [shared/catalog.json](shared/catalog.json) is the single service catalogue used by both builds.
- [infra/](infra/) and [scripts/](scripts/) contain container definitions and repository-wide utilities.

## Project skills

Codex discovers the following skills in [.agents/skills/](.agents/skills/). They are optional development tools and stay outside the public app.

| Skill | When to use it |
| --- | --- |
| [$caveman](.agents/skills/caveman/SKILL.md) | Ask for concise replies while keeping technical details intact. Say “normal mode” to switch back. |
| [$impeccable](.agents/skills/impeccable/SKILL.md) | Review and refine the interface. For example, use `$impeccable audit` for accessibility or `$impeccable polish` for a final visual review. |
| [$review-status-source](.agents/skills/review-status-source/SKILL.md) | Check provider coverage, permissions, freshness and evidence. |
| [$verify-outacheck](.agents/skills/verify-outacheck/SKILL.md) | Verify the app, browser layouts and local release. |

The project includes [Caveman’s core instructions](https://github.com/juliusbrussee/caveman/tree/c5fea1e0b4f1a619f1c92f0ca5faa78d746bff97/skills/caveman) and a project adaptation of [Impeccable’s Codex edition](https://github.com/pbakaus/impeccable/tree/ba1ff6f68a9f5ac8b0ef3275214765a0ec41a83f/.agents/skills/impeccable). Impeccable uses DESIGN.md and local Playwright checks. Its downloadable engine, hooks and live overlay are excluded.

The optional [.codex/config.toml](.codex/config.toml) configures the hosted Context7 MCP server for trusted Codex projects without a stored token.

## Start locally

Use Docker Compose v2 or newer with Linux containers and Python 3.14. From the repository root run

```sh
python scripts/init_secrets.py
docker compose build db api web
docker compose --env-file .env.example up -d --no-build --wait
python scripts/smoke.py
```

Visit [the local site](http://127.0.0.1:8080). Only Caddy binds host ports, both loopback. The default local request opens the global view. To simulate a Colombian visit, run `curl -I -H "CF-IPCountry: CO" http://127.0.0.1:8080/` and check for a 302 to `/co`. Stop it with `docker compose down`. Keep the database volume and secrets together.

The catalogue has 34 Australian and 21 global feeds. The service overview counts matching directory results and shows both shares. Choose Australian only for national totals. Selecting a state shows matching regional components, jurisdiction-specific services and notices. Global reports stay off the map. The example environment leaves `ENABLED_SOURCES` empty for offline verification. Unset any shell override first. Manual checkers and historical registers are excluded. No fixtures or build-time status snapshots ship.

Set `ENABLED_SOURCES=all` in the root `.env` to check all approved feeds, or list individual slugs separated by commas. This release requires a rebuild before using `all`. Follow the [server instructions](DEPLOYMENT.md#enable-all-approved-feeds). See the [source review](DATA_SOURCES.md) for scope and limitations.

## Development and checks

Use Node 24.15 or later in the 24 series, pnpm 12.31.0 and uv 0.14.0 with CPython 3.14. Frontend dependency install scripts are disabled. Use the pinned pnpm version in frontend/package.json. Run these checks from the repository root with a reviewed Chromium build available to Playwright.

```sh
cd backend
uv sync --locked
uv run --frozen ruff check server migrations ../scripts
uv run --frozen ruff format --check server migrations ../scripts
uv run --frozen python -m mypy
uv run --frozen python -m pytest
uv run --frozen python -m pip_audit
cd ../frontend
pnpm install --frozen-lockfile --ignore-scripts
pnpm audit
pnpm run format:check
pnpm run lint
pnpm run typecheck
pnpm test
pnpm run build
pnpm run e2e
cd ..
docker compose run --rm --no-deps migrate python -m alembic check
python scripts/smoke.py
```

The final two checks use the local stack above. For API development in backend/, set DATABASE_URL to sqlite:///local.db, run `uv run alembic upgrade head` and `uv run uvicorn server.api:app --port 8173 --no-access-log`. In frontend/ run `node scripts/preview.mjs` after building for a same-origin test preview on 127.0.0.1:4173. Stop the preview before Playwright uses this port. Use Caddy or the preview for country routing. The framework dev server alone lacks the edge redirects and API proxy. Tests use temporary databases and browser interception. The preview server is test-only.

## Lighthouse

Build and start the local stack as above. Leave provider polling disabled. Run the optional Linux browser check from the repository root.

```sh
docker compose build lighthouse
docker compose run --rm --no-deps lighthouse
```

The browser shares Caddy’s loopback interface and writes JSON reports in `frontend/test-results/linux/lighthouse/`. The checks profile stays out of the default stack. The browser image is separate from the web image.

For a native run with the project’s Playwright Chromium installed, run `pnpm run lighthouse` in `frontend/`. Set `HTTP_PORT` if Caddy listens on a different local port. Native results go in `frontend/test-results/lighthouse/`.

Both commands compare the served sitemap with the route list and shared catalogue, then load every public page sequentially with Lighthouse’s default mobile and desktop profiles. A redirect, missing score or any category below 100 fails the run. See `scores.json` alongside the individual reports. Append paths such as `/global /au /au/services/ /au/services/ubank/` to investigate a subset in the `targeted/` subdirectory. Run Playwright first as it clears its results directory. Playwright checks the 404 page separately.

Run on an idle machine. Performance is sensitive to CPU contention. These local checks exercise a release build with no provider observations. They cannot predict field performance.

## Country routing verification on 21/12/2026

Local tests covered every supported country code and all unused two-letter combinations, direct links, the global fallback, country switching and query strings. The 54 canonical pages passed link and script policy checks. All 48 backend tests, nine frontend unit tests and 17 browser scenarios passed. The [checklist](TASKS.md) records checks that still need a live deployment.

## Earlier frontend review on 21/12/2026

All 48 Python tests, seven frontend unit tests and 15 browser scenarios passed. Chromium and axe exercised keyboard navigation, emulated touch, comparison scrolling, theme switching, loading, expiry after a failed refresh, disabled feeds, footer links, section pages, the 404 and metadata. The [Impeccable review](FRONTEND_AUDIT.md) covers all 34 public routes and the 404 at five widths in both themes. Both dependency audits reported no known vulnerabilities.

The Linux Lighthouse run passed 51 of 68 audits at the strict 100 threshold. All 34 desktop pages scored 100 in every category. On mobile, 17 Performance scores were below 100. The other four categories passed on every page.

The local Compose smoke test covered all service pages, the source guide, the sitemap and the API with live polling disabled. PostgreSQL upgrade and schema comparison passed. The earlier SQLite migration round trip was verified on 20/12/2026. The temporary stack was removed. No public infrastructure was provisioned.

## Feed validation on 19/12/2026

A one-off validation through the worker, PostgreSQL and API covered 24 official summaries and 24 incident histories. Seven historical intervals had reversed timestamps and were excluded. After expiry all 24 statuses reverted to Unknown and the 452 valid resolved reports were retained. Disabled sources exposed no stored observations. The release ships without the sample. See the [validation results](DATA_SOURCES.md#validation-results) for counts, source links and limitations.

## Operations

- [Architecture](ARCHITECTURE.md) and [design](DESIGN.md)
- [Security and threat model](SECURITY.md)
- [Data sources, licences and limitations](DATA_SOURCES.md)
- [Deployment, backups and release gates](DEPLOYMENT.md)
- [Implementation status](TASKS.md)

Built in Melbourne by [Camilo Oviedo](https://www.camilooviedo.com/) with the help of AI.
