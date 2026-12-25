#!/usr/bin/env bash
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_ENVIRONMENT:-}" == github-hosted ]] || exit 2
cd "$(dirname "$0")/../.."
project="jobly-r06-ingest-${GITHUB_RUN_ID:?}-${GITHUB_RUN_ATTEMPT:?}-$RANDOM"
dir=scripts/release/r06
m=supabase/migrations
stack=(docker compose --env-file /dev/null -f "$dir/ingest/compose.yaml" -p "$project")
cleanup() {
  "${stack[@]}" down --volumes --remove-orphans --timeout 5 >/dev/null || true
}
trap cleanup EXIT
"${stack[@]}" pull --quiet
"${stack[@]}" up --wait -d db
[[ "$(docker network inspect "${project}_default" --format '{{.Internal}}')" == true ]]
sql() {
  "${stack[@]}" exec -T db psql -X -qAt -U postgres -d jobly_r06_ci -v ON_ERROR_STOP=1
}
# The same isolated base schema and production functions as the R06 SQL suite.
# No replay of its completed SQL-only assertions.
sql <"$dir/schema.sql"
sql <"$m/20260917143000_partner_ba_operating_system_and_recruiter_billing.sql"
sql <"$m/20260917223000_add_distributor_acquisition_commission_idempotency.sql"
sql <"$m/20261106040000_payment_sms_mobile_money_foundation.sql"
sql <"$m/20261201130000_b1_subscription_sms_finalizer.sql"
sql <"$m/20261202105245_b1_atomic_refund_verified.sql"
sql <"$dir/ingest/fixture.sql"
"${stack[@]}" up -d rest
"${stack[@]}" run --no-deps --rm -T verify
sql <<'SQL'
do $$
begin
  if (select count(*) from "Payment") <> 4 or
     (select count(*) from "Subscription") <> 4 or
     (select count(*) from "PaymentSmsReceipt" where "processingStatus"='MATCHED') <> 4 or
     (select count(distinct (p.provider,s."productType"))
        from "Payment" p
        join "Subscription" s on s.id=p."subscriptionId" and s."userId"::text=p."userId"
        join "PaymentSmsReceipt" r on r."matchedPaymentId"=p.id and r."transactionId"=p."reportedTransactionId"
        where r."processingStatus"='MATCHED' and r.provider=p.provider and r.amount=p.amount
          and p.status='REFUNDED' and p."paidAt" is not null and p."refundedAt" is not null
          and s.status='CANCELED' and s."canceledAt" is not null) <> 4
  then raise exception 'R06 order, receipt or entitlement mismatch'; end if;
end $$;
SQL
echo "R06 • 4 isolated order histories checked across both operators and products. No real transaction."
