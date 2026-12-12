#!/usr/bin/env bash
# Local test environment: Postgres (+ all migrations + seed) → PostgREST → gateway.
#   tests/support/test-env.sh up     start everything (fresh database each time)
#   tests/support/test-env.sh down   stop everything
# Needs: PostgreSQL 14+ server binaries, a PostgREST binary (POSTGREST_BIN), Node.
set -euo pipefail
cd "$(dirname "$0")/../.."
DIR=${TEST_ENV_DIR:-/tmp/unplugged-test-env}
PGBIN=${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}
POSTGREST_BIN=${POSTGREST_BIN:-postgrest}
command -v "$POSTGREST_BIN" >/dev/null || { echo "PostgREST not found: set POSTGREST_BIN to its path (https://github.com/PostgREST/postgrest/releases)" >&2; exit 1; }
PGPORT=55432
export JWT_SECRET=${JWT_SECRET:-test-secret-test-secret-test-secret-0123}
as_pg() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$*"; else bash -c "$*"; fi; }

down() {
  [ -f "$DIR/postgrest.pid" ] && kill "$(cat "$DIR/postgrest.pid")" 2>/dev/null || true
  [ -f "$DIR/gateway.pid" ] && kill "$(cat "$DIR/gateway.pid")" 2>/dev/null || true
  [ -d "$DIR/data" ] && as_pg "$PGBIN/pg_ctl -D $DIR/data -m fast stop" >/dev/null 2>&1 || true
}

up() {
  down
  rm -rf "$DIR" && mkdir -p "$DIR" && chmod 777 "$DIR"
  as_pg "$PGBIN/initdb -D $DIR/data -A trust -U postgres" >/dev/null
  as_pg "$PGBIN/pg_ctl -D $DIR/data -o '-p $PGPORT -k $DIR -c listen_addresses=127.0.0.1' -l $DIR/pg.log start" >/dev/null
  for _ in $(seq 30); do psql -h "$DIR" -p $PGPORT -U postgres -c 'select 1' >/dev/null 2>&1 && break; sleep 0.3; done
  psql -h "$DIR" -p $PGPORT -U postgres -q -c 'create database unplugged'
  local args=(-h "$DIR" -p $PGPORT -U postgres -d unplugged -q -v ON_ERROR_STOP=1 -f tests/support/supabase-stub.sql)
  for f in supabase/migrations/*.sql; do args+=(-f "$f"); done
  psql "${args[@]}" -f tests/support/seed.sql

  cat > "$DIR/postgrest.conf" <<CONF
db-uri = "postgres://authenticator:authenticator@127.0.0.1:$PGPORT/unplugged"
db-schemas = "public"
db-anon-role = "anon"
jwt-secret = "$JWT_SECRET"
jwt-aud = "authenticated"
server-port = 3001
CONF
  nohup "$POSTGREST_BIN" "$DIR/postgrest.conf" >"$DIR/postgrest.log" 2>&1 &
  echo $! >"$DIR/postgrest.pid"
  PORT=54321 POSTGREST_URL=http://127.0.0.1:3001 DATABASE_URL="postgres://postgres@127.0.0.1:$PGPORT/unplugged" \
    nohup node tests/support/gateway.mjs >"$DIR/gateway.log" 2>&1 &
  echo $! >"$DIR/gateway.pid"
  for _ in $(seq 50); do curl -sf http://127.0.0.1:3001/ >/dev/null 2>&1 && curl -s http://127.0.0.1:54321/__test/mail >/dev/null 2>&1 && break; sleep 0.3; done
  # The seeded CV file
  curl -s -X POST --data-binary "%PDF-1.4 test cv" "http://127.0.0.1:54321/__test/seed-file?key=cvs/00000000-0000-4000-8000-000000000003/cv-construction.pdf&type=application/pdf" >/dev/null
  echo "test env up (logs in $DIR)"
}

"${1:-up}"
