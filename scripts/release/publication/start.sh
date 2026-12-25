#!/usr/bin/env bash
set -euo pipefail
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted ]]
src=scripts/release/fullstack
sed '/^node scripts\/release\/fullstack\/bootstrap.mjs cases/,$d' "$src/start.sh" >"$RUNNER_TEMP/isolated-pub.sh"
source "$RUNNER_TEMP/isolated-pub.sh"
dir=scripts/release/publication
pg <<'SQL'
alter table public."RecruiterJob" add "companyName" text, add location text,
 add "countryCode" text, add "distributionScope" text, add "targetCountryCodes" text[],
 add mode text, add contract text, add salary text, add sector text, add tags text[];
create table public."RecruiterProfile"(id text, "userId" text, "companyName" text);
create table public."PromoRedemption"(userid text, producttype text, grantedplan text,
 startsat timestamptz, endsat timestamptz, revokedat timestamptz);
create table public."Subscription"(id text, "planCode" text, "userId" text, status text, "productType" text,
 "currentPeriodStart" timestamptz, "currentPeriodEnd" timestamptz,
 "trialStartedAt" timestamptz, "trialEndsAt" timestamptz, "createdAt" timestamptz);
notify pgrst,'reload schema';
SQL
sleep 2
# The isolated SDK accepts only 127.0.0.1. The preview flag is passed only to offer handlers.
sed '/^const job=await read/,$d' "$src/bootstrap.mjs" >"$dir/check.mjs"
cat "$dir/cases.inc.mjs" >>"$dir/check.mjs"
node "$dir/check.mjs" cases
