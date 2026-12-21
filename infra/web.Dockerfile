FROM golang:1.27.5-alpine@sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa AS proxy
WORKDIR /edge
COPY infra/caddy/go.mod infra/caddy/go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 go build -mod=readonly -trimpath -ldflags="-s -w" -o /caddy github.com/caddyserver/caddy/v2/cmd/caddy \
    && mkdir -p /state/data/caddy /state/config/caddy

FROM node:24-slim@sha256:b8ef318092bacd1c39b6c63bd42e4b517f26858d5103f88c9f91bd05a5c7745a AS build
WORKDIR /web/frontend
COPY frontend/package.json frontend/pnpm-lock.yaml frontend/pnpm-workspace.yaml ./
RUN corepack enable pnpm && pnpm install --frozen-lockfile --ignore-scripts
COPY shared/catalog.json /web/shared/
COPY frontend/app ./app
COPY frontend/lib ./lib
COPY frontend/components ./components
COPY frontend/scripts/headers.mjs ./scripts/headers.mjs
COPY frontend/public ./public
COPY frontend/next.config.mjs frontend/postcss.config.mjs frontend/tsconfig.json frontend/map.json ./
ARG NEXT_PUBLIC_GITHUB_URL
ARG NEXT_PUBLIC_LINKEDIN_URL
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm run build

# Optional test target. The final Caddy image only copies the static export.
FROM mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199 AS lighthouse
WORKDIR /web/frontend
COPY --from=build /web/frontend/node_modules ./node_modules
COPY --from=build /web/shared/catalog.json /web/shared/catalog.json
COPY --from=build /web/frontend/lib/routes.ts ./lib/routes.ts
COPY frontend/scripts/lighthouse.mjs ./scripts/lighthouse.mjs
ENV HOME=/tmp LIGHTHOUSE_CONTAINER=1
USER pwuser
ENTRYPOINT ["node", "scripts/lighthouse.mjs"]

FROM scratch
ENV XDG_CONFIG_HOME=/config XDG_DATA_HOME=/data
COPY --from=proxy /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
COPY --from=proxy /caddy /usr/bin/caddy
COPY --from=proxy --chown=10001:10001 /state/ /
COPY --from=build /web/frontend/out /srv
COPY --from=build /web/frontend/.next/security.caddy /etc/caddy/security.caddy
COPY --from=build /web/frontend/.next/countries.caddy /etc/caddy/countries.caddy
COPY infra/Caddyfile /etc/caddy/Caddyfile
USER 10001:10001
ENTRYPOINT ["/usr/bin/caddy"]
CMD ["run","--config","/etc/caddy/Caddyfile","--adapter","caddyfile"]
