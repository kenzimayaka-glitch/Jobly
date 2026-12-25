#!/usr/bin/env bash
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_ENVIRONMENT:-}" == github-hosted ]] || {
  echo "Requires a GitHub-hosted Actions runner" >&2
  exit 1
}
cd "$(dirname "$0")/../.."
for dep in next typescript @supabase/supabase-js; do
  [[ -d "node_modules/$dep" ]] || { echo "Missing dependency $dep" >&2; exit 1; }
done

# Unique project and internal bridge. Never import settings from .env files.
project="jobly-r01-${GITHUB_RUN_ID:?}-${GITHUB_RUN_ATTEMPT:?}-${RANDOM}"
stack=(docker compose --env-file /dev/null -f scripts/release/r01/compose.yaml -p "$project")
cleanup() {
  "${stack[@]}" down --volumes --remove-orphans --timeout 5 >/dev/null || true
}
trap cleanup EXIT
"${stack[@]}" pull --quiet
"${stack[@]}" up -d db mailbox template auth rest
[[ "$(docker network inspect "${project}_default" --format '{{.Internal}}')" == true ]]
if ! "${stack[@]}" run --no-deps --rm -T verify; then
  "${stack[@]}" ps --all
  # Never dump raw service logs. For a failed launch, emit only recognised
  # migration and infrastructure error labels, without database URLs or tokens.
  "${stack[@]}" logs --no-color auth rest db 2>&1 | grep -Eio 'permission denied|does not exist|SQLSTATE [A-Z0-9]{5}|connection refused|failed to run migrations|unsupported protocol scheme|failed to parse|invalid configuration' | sort -u || true
  exit 1
fi
# Independent persisted evidence from both schemas. The SQL emits no identifiers.
"${stack[@]}" exec -T db psql -X -U postgres -d jobly -v ON_ERROR_STOP=1 <<'SQL'
do $$
begin
  if (select count(*) from auth.users) <> 1 or
     (select count(*) from public."User") <> 1 or
     (select count(*) from public."Profile") <> 1 or
     not exists (
       select 1 from auth.users a
       join public."User" u on u."authUserId"=a.id and u.email=a.email
       join public."Profile" p on p."userId"=u.id
       where a.email_confirmed_at is not null and length(a.encrypted_password)>0
         and u."privacyAcceptedAt" is not null and u.username='JB-CI'
         and p.country='CM' and u."aiWelcomeCredits"=30
     ) then
    raise exception 'R01 account integrity check failed';
  end if;
  if (select count(distinct c.sid) from public.ci_sessions c
      join auth.sessions s on c.sid=s.id and c.subject=s.user_id) < 2 then
    raise exception 'R01 did not verify two distinct provider sessions';
  end if;
end $$;
select 'R01 verified in temporary PostgreSQL: 1 confirmed identity, 1 user, 1 profile, 2 separate authenticated sessions' as result;
SQL
