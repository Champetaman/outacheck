# Security and threat model

Report suspected vulnerabilities privately to [support@outacheck.com](mailto:support@outacheck.com). Include the page, time, impact and safe steps to reproduce the issue. Do not send credentials, bank details or personal information. Keep reports private until remediation. Send privacy enquiries to [privacy@outacheck.com](mailto:privacy@outacheck.com).

## Trust boundaries and controls

- Public internet to edge. Anonymous clients may exhaust resources, inject paths or attempt cross-origin writes. Accept fixed GET routes only, cap traffic, enforce HTTPS and a strict browser policy. No session authority or mutations means no CSRF token is needed. Revisit before adding any write or privileged surface. Require MFA, RBAC and an audit trail for future administration.
- Country routing. The edge country header is an approximate navigation hint. The allowlist limits it to local paths. It confers no access or identity. Explicit country paths always take precedence. Do not cache visitor-specific redirects or retain the country in browser storage.
- Provider network to worker. DNS rebinding, redirects, decompression and hostile payloads threaten internal services and availability. Restrict to pinned catalogue hosts and paths, validate every resolved IP, connect to a checked address with hostname TLS, refuse redirects and compression, cap bytes, time and attempts. Parse only bounded JSON fields. Never execute feed markup, follow supplied links or store free-form update bodies.
- Worker to database. A forged or delayed report could mislead visitors. Check page identity, reject future or stale transport data, separate event, publication and observation times and retain evidence. Fail closed on schema drift. Bind SQL values and split credentials.
- API to browser. Treat every label as text, generate destinations from reviewed configuration and expire client views. Do not collect search strings or analytics. Keep logs to fixed events and source identifiers.
- Build to production. Review locks, workflow permissions and changes to trust roots. Scan secrets, dependencies and release images. Isolate secrets from source, images and build logs.

Residual risks include compromised publishers or hosts, incomplete upstream reporting, denial of service across many clients, operator error and third-party link privacy. Controls target applicable [OWASP ASVS Level 2](https://asvs.owasp.org/) areas. Independent verification and operational review remain necessary.

## Deployment controls and residual limits

- Requests are limited to 60 per minute per address or IPv6 /64 with a global cap of 1,200 per API process. Counters last one fixed window. Health probes share limits. This trades some availability for bounded memory. Use one process and configure an upstream limit before scaling.
- Only Caddy publishes ports. Its normal access log is disabled. The API trusts forwarding headers from its isolated network. Never expose port 8000 or add untrusted workloads to that network. Review reverse proxy error logs and Docker host access separately.
- The feed catalogue rejects duplicate host names, slugs and publisher page IDs. The worker accepts only catalogue feeds and limits concurrent requests to three. The reserved value `all` enables every catalogue entry. Confirm permission before merging a source and remove it from the enabled selection if permission ends. State abbreviations are ignored for global feeds. Invalid historical intervals are counted without recording the publisher's prose in logs.
- Service navigation stays on this origin. Optional source references use reviewed catalogue hosts, fixed paths and validated incident identifiers. The browser sends no referrer or search data.
- Each fetch is a short-lived Python subprocess with a 14-second deadline, four-second socket timeout, a 512 KiB body cap, no redirect, one retry and a two-second pause. Treat all external fields as data. TLS certificate verification remains enabled. No response-supplied URL controls a request or a rendered link.
- Deployment images use numeric or named non-root users, read-only root filesystems, no extra Linux capabilities, private networks, bounded logs and dedicated Compose secrets. The database initialisation container requires the role secrets at bootstrap. A compromise of the database host or privileged Docker account is out of scope for these controls. Rotate all credentials after such an event.
- Locks and pinned base manifests need maintenance. CI rejects any high or critical image finding. The edge build uses the official Caddy command and pinned Go modules. Rebuild and validate both the binary and Caddyfile after dependency updates. Exported HTML must never be modified independently of its generated CSP.
- Confirm source permission, privately monitored security contact, TLS and recovery on the intended host before launch. No external penetration test, formal ASVS attestation or exhaustive WCAG audit has been carried out.

## Local verification on 19/12/2026

The first image scans flagged distribution packages, pip’s bundled packaging dependencies, the PostgreSQL privilege-switch helper and a prebuilt Caddy binary. We changed to pinned Alpine fixes, removed pip from the runtime and removed the unused helper. Caddy now uses the official v2.11.9 command built with Go 1.27.5 and reviewed module updates in infra/caddy/go.mod and go.sum. Use the Caddy build-info command to confirm its module version. A directly compiled binary can display “unknown” for the short version.

Trivy reported no high or critical findings on the resulting backend, PostgreSQL and web images. This covers supported packages in the scanned Linux images and the available advisory database on the review date. Lower severities were outside the image gate. The frontend and Python dependency audits reported no known dependencies with advisories. Gitleaks found no leaks in the Git-visible source tree. None of these scans guarantees an absence of vulnerabilities.
