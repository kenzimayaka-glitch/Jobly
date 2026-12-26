#!/usr/bin/env bash
set -euo pipefail
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted ]]
umask 077
base=scripts/release/r06/ingest
# Reuse only the SQL preparation. This separate job has its own Android checks.
sed -e '/ run --no-deps --rm -T verify/,$d' -e '/^trap cleanup EXIT/d' -e '/^cd /d' \
 -e '/^sql <"\$dir\/ingest\/fixture.sql"$/a sql <scripts/release/r06-wire/admin.sql' \
 -e 's/pull --quiet$/pull --quiet db rest/' scripts/release/jobly-r06-ingest.sh >"$RUNNER_TEMP/prepare-sms.sh"
source "$RUNNER_TEMP/prepare-sms.sh"
printf '%s' "$project" >"$RUNNER_TEMP/r06-project"
rest="$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' "$("${stack[@]}" ps -q rest)")"
[[ "$rest" =~ ^(172|192|10)\.[0-9]+\.[0-9]+\.[0-9]+$ ]]
out=scripts/release/r06-wire/receiver.mjs
sed -e '/^const scenarios = /,$d' -e "s|http://rest:3000|http://$rest:3000|" \
 -e 's/^before(async () => {/await (async () => {/' -e '/^await (async () => {/,/^});/s/^});/})();/' \
 -e '/^  for (const provider of /,/^  }$/d' "$base/checkout.test.mjs" >"$out"
# No seeded devices. Only the real ADMIN routes may create credentials and configs.
if grep -Eq 'tokenHash|PaymentSms(Device|ProviderConfig).*insert' "$out"; then exit 1; fi
cat scripts/release/r06-wire/receiver.inc.mjs >>"$out"
node --check "$out"
nohup node "$out" </dev/null >"$RUNNER_TEMP/r06-output" 2>&1 &
echo $! >"$RUNNER_TEMP/r06-pid"
curl -fs --cacert "$RUNNER_TEMP/wire.pem" --max-time 3 --retry 30 --retry-all-errors --retry-delay 2 https://127.0.0.1:18777/ready >/dev/null
