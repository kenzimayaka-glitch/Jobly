#!/usr/bin/env bash
set -euo pipefail
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted ]]
docker network create r05-net >/dev/null
docker run --rm -d --network r05-net --name r05-db --tmpfs /var/lib/postgresql/data:rw,nosuid,nodev,size=512m \
 -e POSTGRES_DB=jobly_r02_ci -e POSTGRES_PASSWORD="$(cat /proc/sys/kernel/random/uuid)" postgres:17 -c timezone=UTC >/dev/null
for i in {1..70}; do
 if docker exec r05-db pg_isready -q -h 127.0.0.1 -U postgres -d jobly_r02_ci; then break; fi
 sleep 1
done
for path in scripts/release/r02/fixture.sql supabase/release/jobly-native-offers.sql scripts/release/r05/connected.sql; do
 docker exec -i r05-db psql -X -qAt -U postgres -d jobly_r02_ci -v ON_ERROR_STOP=1 <"$path"
done
docker run --rm -d --network r05-net --name r05-rest -p 127.0.0.1:18778:3000 \
 -e PGRST_DB_URI=postgres://ci_rest:demo-internal@r05-db:5432/jobly_r02_ci -e PGRST_DB_ANON_ROLE=service_role \
 -e PGRST_DB_SCHEMAS=public -e PGRST_LOG_LEVEL=error postgrest/postgrest:v14.18 >/dev/null
curl --max-time 4 -fs --retry-all-errors --retry 10 --retry-delay 1 'http://127.0.0.1:18778/RecruiterJob?select=id&limit=1' >/dev/null
nohup node scripts/release/r05/server.mjs </dev/null >"$RUNNER_TEMP/r05.log" 2>&1 &
echo $! >"$RUNNER_TEMP/r05.pid"
curl --max-time 3 -fs --retry-all-errors --retry 8 --retry-delay 1 http://127.0.0.1:18777/session >/dev/null
