# Deployment runbook

This configuration defaults to a local evaluation on 127.0.0.1. No external deployment, DNS change, publication or subscription is part of verification.

## Release gates

1. Obtain recorded permission for each automated integration, publisher attribution, retention and public display. Keep ENABLED_SOURCES empty until then. Check privacy and terms against actual hosting arrangements. Verify control of the domain and the proposed security@outacheck.com inbox.
2. Run the README checks. The GitHub workflow builds, tests and scans local images on its runner with read-only repository permissions. It has no deployment credentials, registry push or release upload. Review any scanner finding and update affected pins before promotion. Use the tested revision and a fresh lock check.
3. Test backup restoration, upstream failure, alerts, clock synchronisation and accessibility on the target. Review the threat model. Verify a supported Docker version, firewall rules, security updates and storage capacity. Limit SSH access. Use only reviewed, trusted local users in the Docker group.
4. Run production steps only with launch authorisation. Rehearse on an isolated machine first. Never run two ingestion workers for one database.

## Local build and release

Use the README commands on Linux. Generate secrets on the target. Keep the secrets directory mode 0700. Files must be readable by their assigned unprivileged container users. The container build explicitly excludes the directory. Back up encrypted secrets separately. Changing the files alone does not rotate PostgreSQL passwords. Coordinate ALTER ROLE with credential replacement and restart each consumer. Roles are provisioned only when a new database volume is initialised.

For an offline release, package tested images locally with `docker image save -o outacheck-release.tar outacheck-postgres:local outacheck-backend:local outacheck-web:local` outside the repository. Record a checksum and keep the corresponding Compose file, pinned database reference and role script. Load only trusted archives with `docker image load -i outacheck-release.tar` on the target. The default build is also reproducible directly from source.

## Linux VPS and Cloudflare

Caddy serves the [Next.js static export](https://nextjs.org/docs/app/guides/static-exports) and the same-origin API. There is no Node production server. Set optional NEXT_PUBLIC_GITHUB_URL and NEXT_PUBLIC_LINKEDIN_URL before the web build. Only HTTPS links to those domains render.

After domain and deployment approval, point outacheck.com at the VPS, set `SITE_ADDRESS=outacheck.com`, BIND_ADDRESS to the intended interface, HTTP_PORT to 80 and HTTPS_PORT to 443. Caddy uses internal ports 8080 and 8443, with persistent certificate storage. Publish only those two host ports. Review Docker's firewall rules explicitly. Prevent access to the Docker daemon and database. Verify HTTP redirection, TLS, CSP, HSTS, 404 behaviour and API health through the public hostname. The smoke script targets local HTTP defaults only.

### Country detection

Proxy outacheck.com through Cloudflare with Full (strict) TLS. In Network, enable [IP Geolocation](https://developers.cloudflare.com/network/ip-geolocation/) so the origin receives [CF-IPCountry](https://developers.cloudflare.com/fundamentals/reference/http-headers/#cf-ipcountry). Only the country header is needed. Do not enable additional location headers. Without an edge providing this header, visitors to the bare domain see /global and can choose any country manually.

Restrict direct origin access and ensure the proxy sets the header itself. Bypass edge caching for the root, unprefixed pages and country redirects. Visit the root from several countries, check the 302 Location and Cache-Control headers, then open a different explicit country link and confirm the address stays unchanged. Verify /api/health and /sitemap.xml are served directly. IP estimates can be wrong, especially on VPNs.

Disable HTML and script transformations, third-party injection and caching for /api/* and HTML. Cache immutable fingerprinted assets only. For a proxied origin restrict ingress to current trusted proxy ranges, configure trusted proxy handling and test client identity before relying on per-address limits. Otherwise the origin sees the proxy address. For another host, reproduce the same-origin API proxy and the redirects and rewrites from frontend/.next/countries.caddy. Use the matching per-market policies in frontend/.next/headers.json. A bare static upload lacks country routing, API routing and the CSP. Never reuse hashes from another build.

## Existing installations

The Compose project name is now outacheck. Compose creates separate volumes under the new name. Before upgrading an existing installation, identify its project and volumes, back up the database and keys and keep the original project name with `COMPOSE_PROJECT_NAME` until the volume migration is verified. Do not start a second worker or discard existing storage.

## Database and monitoring

Compose uses PostgreSQL 17 with separate schema owner, reader and writer accounts. For Neon use separate least-privilege accounts provisioned in a dedicated database, grant the equivalent rights in infra/roles.sh and backend/migrations/versions, mount a distinct DATABASE_URL_FILE for each service and supply postgresql+psycopg connection strings with certificate verification. Enable narrowly scoped egress to the database for API and migrations, remove local database dependencies and use a direct connection for Alembic. Role grants in revision 0001 run only for the local role named owner. Apply explicit grants separately for other role names. Neon has not been exercised here.

Monitor /api/health for database connectivity. Monitor /api/v1/status observation age per enabled provider and alert on null or expired readings and repeated poll_failed logs. Review history_interval_rejected counts with the provider before relying on incomplete comparisons. Check database size, CPU, memory, certificate renewals and backup age. Summary snapshots are retained for 90 days per successfully polling source. Resolved history imports are bounded to 366 days. Older incident records can remain in storage. Establish a retention and purge schedule consistent with each licence. Avoid raw payloads, IP addresses or query terms in logs.

Before an upgrade take an encrypted backup with pg_dump in custom format. On a Linux host use `docker compose exec -T db pg_dump -U postgres -d monitor -Fc > /protected/monitor.dump` with owner-only file permissions. Test pg_restore in an isolated database with matching roles. Keep a tested previous build. For rollback stop the worker, restore a compatible database or reviewed backwards migration and restart the previous images. Revision 0001 downgrade drops tables and is for disposable tests only. Never discard the production volume during rollback.
