#!/usr/bin/env bash
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_ENVIRONMENT:-}" == github-hosted ]] || exit 2
cd "$(dirname "$0")/../../.."
r=scripts/release/r07-credits
project="jobly-r07-${GITHUB_RUN_ID:?}-${GITHUB_RUN_ATTEMPT:?}-$RANDOM"
stack=(docker compose --env-file /dev/null -f "$r/compose.yaml" -p "$project")
cleanup() {
  "${stack[@]}" down --volumes --remove-orphans --timeout 5 >/dev/null || true
}
trap cleanup EXIT
"${stack[@]}" pull --quiet
"${stack[@]}" up --wait -d db
[[ "$(docker network inspect "${project}_default" --format '{{.Internal}}')" == true ]]
sql() {
  "${stack[@]}" exec -T db psql -X -qAt -U postgres -d jobly_r07_ci -v ON_ERROR_STOP=1
}
sql <"$r/fixture.sql"
# The deployed function uses a text comparison when looking up the welcome bonus.
# Reproduce this cast only in the isolated database, leaving migration history intact.
sed 's/FROM "User" WHERE id = p_user_id;/FROM "User" WHERE id = p_user_id::text;/' \
  packages/database/prisma/migrations/20261001090000_ai_welcome_bonus/migration.sql | sql
"${stack[@]}" up -d rest
"${stack[@]}" run --no-deps --rm -T verify
