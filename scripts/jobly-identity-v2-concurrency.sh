#!/usr/bin/env bash
set -euo pipefail
# Runs only on the disposable local PostgreSQL CI service.
test "${DATABASE_URL:-}" = "postgresql://postgres:postgres@localhost:5432/jobly"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -c "insert into public.\"User\" values ('race-a',null),('race-b',null)"
# Two concurrent independent transactions reserve the same normalized alias.
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -c "begin; update public.\"User\" set username='JB-RACE' where id='race-a'; select pg_sleep(1); commit;" >"$tmp/a" 2>&1 &
a=$!
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -c "begin; update public.\"User\" set username='jb-race' where id='race-b'; select pg_sleep(1); commit;" >"$tmp/b" 2>&1 &
b=$!
set +e
wait "$a"; ar=$?
wait "$b"; br=$?
set -e
if ! { [ "$ar" -eq 0 ] && [ "$br" -ne 0 ]; } && ! { [ "$ar" -ne 0 ] && [ "$br" -eq 0 ]; }; then cat "$tmp/a" "$tmp/b"; exit 1; fi
grep -Eq 'IDENTITY_ALIAS_RESERVED|duplicate key' "$tmp/a" "$tmp/b"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
do $$ begin
 if (select count(*) from public."User" where lower(username)='jb-race')<>1 or (select count(*) from public."JoblyIdentityAlias" where "normalized"='jb-race')<>1 then raise exception 'CONCURRENT_RESERVATION_FAILED'; end if;
end $$;
select 'JOBLY_IDENTITY_CONCURRENT_ALIAS_SMOKE_OK' as result;
SQL
