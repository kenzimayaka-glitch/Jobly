-- Only the base tables that precede the tested Jobly SQL migrations.
-- Disposable local database, never a production migration.
do $$ begin
  if current_database() <> 'jobly_r06_ci' or inet_server_addr() is not null then
    raise exception 'This fixture requires the private R06 database over its Unix socket';
  end if;
end $$;
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create type public."UserRole" as enum ('TALENT','RECRUITER','PARTNER');
create table public."User" (id text primary key, role public."UserRole" not null);
create table public."Partner" (
  id uuid primary key default gen_random_uuid(), "userId" uuid unique not null,
  "referralCode" text unique not null
);
create table public."Commission" (
  id uuid primary key default gen_random_uuid(), "partnerId" uuid not null references public."Partner"(id),
  event text not null, amount integer not null, currency text not null, status text not null,
  "createdAt" timestamptz not null default now()
);
create table public."Subscription" (
  id text primary key, "userId" uuid not null, "planCode" text not null, status text not null,
  "billingInterval" text not null, "priceAmount" integer not null, "priceCurrency" text not null,
  provider text not null, "currentPeriodStart" timestamptz, "currentPeriodEnd" timestamptz,
  "canceledAt" timestamptz, "updatedAt" timestamptz default now()
);
create table public."Payment" (
  id text primary key, "userId" text not null references public."User"(id),
  "subscriptionId" text references public."Subscription"(id),
  provider text not null, "externalId" text not null, amount integer not null,
  currency text not null, status text not null, "idempotencyKey" text unique not null,
  "paidAt" timestamptz, "refundedAt" timestamptz, "failureReason" text,
  "createdAt" timestamptz not null default now(), "updatedAt" timestamptz default now()
);
grant usage on schema public to service_role;
grant select,insert,update on public."User",public."Partner",public."Commission",
  public."Subscription",public."Payment" to service_role;
