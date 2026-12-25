#!/usr/bin/env bash
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_ENVIRONMENT:-}" == github-hosted ]] || exit 2
cd "$(dirname "$0")/../../.."
r=scripts/release/r04-links
c=scripts/release/r07-credits
sed -e 's|./gateway.test.mjs:/jobly/gateway.test.mjs:ro|./links.test.mjs:/jobly/links.test.mjs:ro\n      - ../../../app/api:/jobly/app/api:ro|' -e 's|"gateway.test.mjs"|"links.test.mjs"|' "$c/compose.yaml" > "$r/compose.yaml"
project="jobly-links-${GITHUB_RUN_ID:?}-${GITHUB_RUN_ATTEMPT:?}-$RANDOM"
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
sed '/^create table "User"/,$d' "$c/fixture.sql" | sql
sed '/^-- Stub upstream/,$d' scripts/b1-listing-token-smoke.sql | sql
sql < "$r/seed.sql"
sql < supabase/migrations/20261001231915_recruitment360_lot11_public_link_stage_v2.sql
sed -n '/^CREATE OR REPLACE FUNCTION public.mobility_pass_ready(/,/^\$fn\$;/p' supabase/migrations/20261202073357_b5_mobility_pass_verified_funding.sql | sql
sql < "$r/rows.sql"
"${stack[@]}" up -d rest
"${stack[@]}" run --no-deps --rm -T verify
