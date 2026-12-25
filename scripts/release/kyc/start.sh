#!/usr/bin/env bash
set -euo pipefail
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted && "$GITHUB_REPOSITORY" == kenzimayaka-glitch/Jobly ]]
src=scripts/release/fullstack
grep -q '^node scripts/release/fullstack/bootstrap.mjs bucket' "$src/start.sh"
sed '/^node scripts\/release\/fullstack\/bootstrap.mjs bucket/,$d' "$src/start.sh" >"$RUNNER_TEMP/kyc-pg.sh"
source "$RUNNER_TEMP/kyc-pg.sh"
dir=scripts/release/kyc
# Only the minimal pre-existing Partner table and the two real BA migration sections.
pg <<'SQL'
alter table public."User" add username text, add phone text;
create table public."Partner" (
  id uuid primary key default gen_random_uuid(), "userId" text unique not null references public."User"(id),
  "kycStatus" text not null default 'PENDING', "referralCode" text unique not null,
  "payoutProvider" text, "payoutPhone" text
);
alter table public."Partner" enable row level security;
SQL
migration=supabase/migrations/20260917143000_partner_ba_operating_system_and_recruiter_billing.sql
grep -q '^create table if not exists public."PartnerReferral"' "$migration"
sed -n '/^alter table public."Partner"$/,/^create table if not exists public."PartnerReferral"/{ /^create table if not exists public."PartnerReferral"/!p; }' "$migration" | pg
sed -n '/^alter table public."PartnerKyc" enable row level security;/p; /^alter table public."PartnerAgreement" enable row level security;/p' "$migration" | pg
pg <supabase/migrations/20260917143100_partner_agreement_document_content.sql
pg <<'SQL'
do $$ begin
  if (select count(*) from pg_class where relnamespace='public'::regnamespace
    and relname in ('PartnerKyc','PartnerAgreement') and relrowsecurity)<>2
    or exists (select from storage.buckets)
  then raise exception 'Unexpected initial BA setup'; end if;
end $$;
notify pgrst,'reload schema';
SQL
sleep 2
sed -e '/^const {getAuthUser}/,$d' -e '/^const bucket=/,/^}/d' \
  -e 's#path.startsWith(root+"/app/api/auth/")#["ba-onboarding","native-referral"].some(p=>path===root+"/app/api/partner/"+p+"/route.ts")#' \
  "$src/bootstrap.mjs" >"$dir/check.mjs"
cat "$dir/cases.inc.mjs" >>"$dir/check.mjs"
node "$dir/check.mjs" cases
pg <<'SQL'
begin read only;
do $$ begin
  if (select count(*) from public."PartnerKyc")<>1
    or (select count(*) from public."PartnerAgreement")<>1
    or (select count(*) from storage.objects)<>2
    or not exists (select from storage.buckets where id='partner-private-documents' and not public)
    or not exists (
      select from public."Partner" p
      join public."PartnerKyc" k on k."partnerId"=p.id
      join public."PartnerAgreement" a on a.id=p."agreementId" and a."partnerId"=p.id
      join storage.objects f on f.name=k."idFrontPath" and f.bucket_id='partner-private-documents'
      join storage.objects b on b.name=k."idBackPath" and b.bucket_id=f.bucket_id and b.id<>f.id
      where p."kycStatus"='PENDING' and p."kycCompletedAt" is null and k.status='SUBMITTED'
      and k."locationConsent" and k."consentProgramme" and k."consentPrivacy"
      and k."consentSecurity" and k."consentAntiFraud" and k."acceptedAt" is not null
      and a.status='ACCEPTED' and a.version=k."termsVersion" and a."acceptedAt"=k."acceptedAt"
    ) then raise exception 'BA consent, private objects or duplicate protection failed'; end if;
end $$;
commit;
select 'J085 J087: two private PNGs, one submitted KYC, one fixture agreement, no human approval';
SQL
