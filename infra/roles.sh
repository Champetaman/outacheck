#!/bin/sh
set -eu
export OWNER_PASSWORD="$(cat /run/secrets/owner)"
export WRITER_PASSWORD="$(cat /run/secrets/writer)"
export READER_PASSWORD="$(cat /run/secrets/reader)"
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
\getenv ownerpass OWNER_PASSWORD
\getenv writerpass WRITER_PASSWORD
\getenv readerpass READER_PASSWORD
REVOKE ALL ON DATABASE monitor FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
CREATE ROLE owner LOGIN PASSWORD :'ownerpass';
CREATE ROLE writer LOGIN PASSWORD :'writerpass';
CREATE ROLE reader LOGIN PASSWORD :'readerpass';
GRANT CONNECT ON DATABASE monitor TO owner,writer,reader;
GRANT USAGE ON SCHEMA public TO owner,writer,reader;
GRANT CREATE ON SCHEMA public TO owner;
ALTER ROLE reader SET default_transaction_read_only=on;
ALTER ROLE reader SET statement_timeout='4s';
ALTER ROLE writer SET statement_timeout='10s';
SQL
unset OWNER_PASSWORD READER_PASSWORD WRITER_PASSWORD
