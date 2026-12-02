#!/usr/bin/env bash
set -euo pipefail
# ONLY the disposable postgres:17 service of the existing B1 refund job.
# Never accept a URL or source database from the environment.
export PGHOST=127.0.0.1 PGPORT=5432 PGUSER=postgres PGPASSWORD=postgres
unset PGDATABASE PGSERVICE PGSERVICEFILE PGOPTIONS
source_db=jobly_refund_test
restore_db=jobly_refund_restore_test
umask 077
archive="$(mktemp)"
trap 'rm -f "$archive"' EXIT
psql -X -d "$source_db" -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO public."Subscription"(id,"userId",status) VALUES ('restore-sub','11111111-1111-4111-8111-111111111111','ACTIVE');
INSERT INTO public."Payment"(id,"userId","subscriptionId",status) VALUES ('restore-pay','11111111-1111-4111-8111-111111111111','restore-sub','SUCCESSFUL');
SQL
pg_dump -Fc -d "$source_db" -f "$archive"
test -s "$archive"
sha256sum "$archive"
createdb "$restore_db"
pg_restore --exit-on-error --single-transaction -d "$restore_db" "$archive"
for table in Payment Subscription; do
  query="SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY id),'[]'::jsonb) FROM public.\"$table\" t"
  test "$(psql -XAt -d "$source_db" -v ON_ERROR_STOP=1 -c "$query")" = "$(psql -XAt -d "$restore_db" -v ON_ERROR_STOP=1 -c "$query")"
done
psql -X -d "$restore_db" -v ON_ERROR_STOP=1 <<'SQL'
DO $$ BEGIN
 IF has_function_privilege('anon','public.jobly_record_refund(text)','EXECUTE') OR has_function_privilege('authenticated','public.jobly_record_refund(text)','EXECUTE') OR NOT has_function_privilege('service_role','public.jobly_record_refund(text)','EXECUTE') THEN RAISE EXCEPTION 'restored grant mismatch'; END IF;
END $$;
SET ROLE service_role;
DO $$ DECLARE r jsonb; BEGIN
 r:=public.jobly_record_refund('restore-pay');
 IF r->'payment'->>'status' IS DISTINCT FROM 'REFUNDED' OR (SELECT status FROM public."Subscription" WHERE id='restore-sub') IS DISTINCT FROM 'CANCELED' THEN RAISE EXCEPTION 'restored RPC behavior'; END IF;
 r:=public.jobly_record_refund('restore-pay');
 IF r->>'idempotent' IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'restored replay'; END IF;
END $$;
RESET ROLE;
SQL
test "$(psql -XAt -d "$source_db" -c "SELECT status FROM public.\"Payment\" WHERE id='restore-pay'")" = SUCCESSFUL
dropdb "$restore_db"
echo B1_REFUND_PG_DUMP_RESTORE_OK
