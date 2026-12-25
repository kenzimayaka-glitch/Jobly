-- Only the extra base fields used by the checkout and entitlement routes.
do $$ begin
  if current_database() <> 'jobly_r06_ci' or inet_server_addr() is not null then
    raise exception 'Only the disposable R06 database is allowed';
  end if;
end $$;
alter table public."Subscription" add column "trialStartedAt" timestamptz,
  add column "trialEndsAt" timestamptz, add column "createdAt" timestamptz default now();
create table public."PromoRedemption" (
  userid text, producttype text, grantedplan text, startsat timestamptz, endsat timestamptz, revokedat timestamptz
);
create table public."IdempotencyKey" (
  id uuid primary key, "userId" text not null, endpoint text not null, key text not null,
  "payloadHash" text not null, "statusCode" integer not null, response jsonb not null,
  "createdAt" timestamptz not null, unique("userId",endpoint,key)
);
grant select on public."PromoRedemption" to service_role;
grant select,insert on public."IdempotencyKey" to service_role;
create role ci_rest noinherit login password 'disposable-ci-only';
grant service_role to ci_rest;
