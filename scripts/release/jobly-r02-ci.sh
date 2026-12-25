#!/usr/bin/env bash
# GitHub Actions only. No database URL, cloud secret, exposed port, or host volume.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == "true" ]] || { echo 'Use GitHub Actions for this test.' >&2; exit 2; }
cd "$(git rev-parse --show-toplevel)"
dir=scripts/release/r02
up=supabase/release/jobly-native-offers.sql
down=supabase/release/jobly-native-offers-down-empty.sql
test_sql=supabase/JOBLY-E2E-ANDROID-OFFERS-TEST.sql
temp=$(mktemp -d)
db="jobly-r02-$RANDOM-$$"
cleanup() {
  docker rm -f "$db" >/dev/null 2>&1 || true
  rm -rf -- "$temp"
}
trap cleanup EXIT
docker run --rm --name "$db" --network none --tmpfs /var/lib/postgresql/data:rw,nosuid,nodev,size=512m \
  -e POSTGRES_DB=jobly_r02_ci -e POSTGRES_PASSWORD="$(cat /proc/sys/kernel/random/uuid)" \
  -d postgres:17 -c timezone=UTC -c statement_timeout=30000 -c log_min_error_statement=panic >/dev/null
for attempt in {1..60}; do
  if docker exec "$db" pg_isready -q -h 127.0.0.1 -U postgres -d jobly_r02_ci; then break; fi
  sleep 1
done
sql() {
  docker exec -i "$db" psql -X -qAt -U postgres -d jobly_r02_ci \
    -v ON_ERROR_STOP=1 -v VERBOSITY=terse "$@"
}
expect() {
  local result
  result=$(sql -c "$1")
  if [[ "$result" != "$2" ]]; then
    printf 'Expected %s, received %s\n' "$2" "$result" >&2
    exit 1
  fi
}
refuse() {
  if sql <"$1" >"$temp/negative" 2>&1 || ! grep -Fq "$2" "$temp/negative"; then
    echo "Missing expected refusal for $1 ($2)" >&2
    cat "$temp/negative" >&2
    exit 1
  fi
}
sql <"$dir/fixture.sql"
# Test both guard and rollback. Never redirect these fixtures to a hosted database.
sql -c 'update storage.buckets set public=true'
refuse "$up" 'Missing quota function or private CV bucket'
sql -c 'update storage.buckets set public=false'
[[ "$(sql <supabase/release/jobly-native-offers-probe.sql)" == OK ]]
expect "select to_regnamespace('jobly_release_probe') is null" t
sql <"$up"
sql <"$down"
expect "select to_regclass('public.jobly_detail_views') is null and to_regclass('public.jobly_direct_receipts') is null and not exists(select from pg_proc where proname in ('jobly_android_offer','jobly_view_counts'))" t
sql <"$up"
refuse "$up" 'already exists'
# The unrelated review RPC intentionally does not exist on this isolated fixture.
# Check the actual preflight output, without a stub or a claim of 9/9 in PROD.
preflight=$(sql <supabase/release/jobly-native-preflight.sql)
echo "PostgreSQL fixture preflight (review outside scope): $preflight"
[[ "$preflight" == 't|t|t|t|t|t|f|t|t' ]]
sql <"$dir/permissions.sql"
[[ "$(sql <"$test_sql")" == OK ]]
expect 'select count(*) from public."Application"' 0
expect 'select count(*) from public."Notification"' 0
echo 'Transactional suite passed, including VUE03 fixed buckets, APPLY03 expiry and APPLY04 quota.'
pdf=$(sed -n "s/^ cv_pdf constant text:='\\([A-Za-z0-9+\/=]*\\)';$/\\1/p" "$test_sql")
[[ "$pdf" == JVBERi* && "$pdf" != *$'\n'* ]]
sql -v "cv_pdf=$pdf" <"$dir/seed.sql"
# Start a second request while the first one still holds the Talent row lock.
# Both must complete and return the same receipt despite distinct request UUIDs.
race() {
  local op=$1 first second i waiting
  sql -c "begin; set local role service_role; select public.r02_request('$op'); select pg_sleep(2); commit;" \
    >"$temp/one" &
  first=$!
  sql -c "begin; set local role service_role; select public.r02_request('$op'); select pg_sleep(2); commit;" \
    >"$temp/two" &
  second=$!
  waiting=f
  for i in {1..15}; do
    waiting=$(sql -c "select exists(select from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid() and wait_event_type='Lock' and cardinality(pg_blocking_pids(pid))>0)")
    [[ "$waiting" == t ]] && break
    sleep 0.1
  done
  wait "$first"
  wait "$second"
  [[ "$waiting" == t ]] || { echo 'Concurrent contention was not observed' >&2; exit 1; }
  cmp "$temp/one" "$temp/two"
  if [[ "$op" == render ]]; then grep -q RECORDED "$temp/one"; else grep -q RECEIVED "$temp/one"; fi
}
race render
race apply
refuse "$down" 'R02_DOWN_REFUSES_DATA'
sql <"$dir/verify.sql"
echo 'R02 SQL passed: 6 view and 8 application scenarios (database portions only), access rights, concurrent clients, account erasure and rollback safeguards.'
echo 'Out of scope: hosted configuration, device, Auth, live Storage, external channels, billing, production notifications and AI.'
