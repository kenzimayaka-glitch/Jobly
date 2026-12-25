#!/usr/bin/env bash
# Only GitHub-hosted runners. No connection string, production credential or host volume.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_ENVIRONMENT:-}" == github-hosted ]] || exit 2
cd "$(dirname "$0")/../.."
dir=scripts/release/r06
m=supabase/migrations
temp=$(mktemp -d)
db="jobly-r06-${GITHUB_RUN_ID:?}-$RANDOM-$$"
cleanup() {
  docker rm -f "$db" >/dev/null 2>&1 || true
  rm -rf -- "$temp"
}
trap cleanup EXIT
docker run --rm --name "$db" --network none --tmpfs /var/lib/postgresql/data:rw,nosuid,nodev,size=512m \
  -e POSTGRES_DB=jobly_r06_ci -e POSTGRES_PASSWORD=disposable-ci-only \
  -d postgres:17 -c timezone=UTC -c statement_timeout=30000 -c log_min_error_statement=panic >/dev/null
for attempt in {1..60}; do
  if docker exec "$db" pg_isready -q -h 127.0.0.1 -U postgres -d jobly_r06_ci; then break; fi
  sleep 1
done
sql() {
  docker exec -i "$db" psql -X -qAt -U postgres -d jobly_r06_ci -v ON_ERROR_STOP=1 "$@"
}
sql <"$dir/schema.sql"
sql <"$m/20260917143000_partner_ba_operating_system_and_recruiter_billing.sql"
sql <"$m/20260917223000_add_distributor_acquisition_commission_idempotency.sql"
sql -c 'grant select,insert on public."PartnerReferral" to service_role'
sql <"$m/20261106040000_payment_sms_mobile_money_foundation.sql"
sql <"$m/20261201130000_b1_subscription_sms_finalizer.sql"
sql <"$m/20261202105245_b1_atomic_refund_verified.sql"
{
  echo 'begin; set local role service_role;'
  cat scripts/b1-billing-sms-integrated-rollback.sql
  echo
  cat "$dir/verify.sql"
} | sql
echo 'R06 • MTN/Orange x Talent/Recruiter, original 46 checks, execute permissions and rollback verified'
sql <"$dir/concurrent.sql"
claim() {
  sql <<'SQL'
begin;
set local role service_role;
select public.finalize_payment_from_sms(
  '00000000-0000-4000-8000-000000000005','payment','00000000-0000-4000-8000-000000000001',now(),'TRANSACTION_ID'
)->>'idempotent';
select pg_sleep(2);
commit;
SQL
}
claim >"$temp/one" &
first=$!
claim >"$temp/two" &
second=$!
waiting=f
for attempt in {1..15}; do
  waiting=$(sql -c "select exists(select from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid() and wait_event_type='Lock' and cardinality(pg_blocking_pids(pid))>0)")
  if [[ "$waiting" == t ]]; then break; fi
  sleep 0.1
done
wait "$first"
wait "$second"
[[ "$waiting" == t ]] || { echo 'Concurrent contention not observed' >&2; exit 1; }
[[ "$(sed '/^$/d' "$temp/one" "$temp/two" | LC_ALL=C sort)" == $'false\ntrue' ]] || {
  echo 'Expected one application and one idempotent replay' >&2
  exit 1
}
sql <"$dir/refund.sql"
echo 'R06 • concurrent replay, one acquisition commission, product isolation and internal refund verified'
