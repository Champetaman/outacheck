FROM ghcr.io/astral-sh/uv:0.14.0@sha256:63f073253f2826c7776cfd6072c08003422c4ada0ed87c7edc734ad2358f2c7f AS uv
FROM python:3.14-alpine@sha256:9d944bbbe74e157fd2489f44c5217fdf29c5edde90a11f1a99626570ae0ce193 AS runtime
# Neither pip nor its vendored packaging libraries are needed in the worker or API.
RUN apk add --no-cache --upgrade busybox=1.38.0-r13 busybox-binsh=1.38.0-r13 ssl_client=1.38.0-r13 sqlite-libs=3.54.1-r1 \
    && python -m pip uninstall -y pip
WORKDIR /app/backend
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PATH=/app/backend/.venv/bin:$PATH
COPY backend/pyproject.toml backend/uv.lock ./
RUN --mount=from=uv,source=/uv,target=/bin/uv uv sync --frozen --no-dev --no-cache --no-install-project
COPY shared/catalog.json /app/shared/
COPY backend/alembic.ini ./
COPY backend/server ./server
COPY backend/migrations ./migrations
USER 10001:10001
CMD ["python","-m","uvicorn","server.api:app","--host","0.0.0.0","--port","8000","--no-server-header","--no-access-log","--limit-concurrency","64","--forwarded-allow-ips","*"]
