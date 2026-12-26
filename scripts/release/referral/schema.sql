-- Applied after R01 only inside its temporary PostgreSQL container.
-- The shared registration fixture already defines the TALENT role.
create table public."AdminIdentity" ("authUserId" uuid, "ownerUserId" uuid, active boolean);
create table public."Partner" (
  id uuid primary key default gen_random_uuid(), "userId" uuid unique not null references "User"(id),
  "referralCode" text unique not null, "kycStatus" text not null,
  "payoutProvider" text, "payoutPhone" text, "partnerType" text
);
create table public."PartnerKyc" ("partnerId" uuid primary key references "Partner"(id), status text not null);
create table public."Commission" (
  id uuid primary key default gen_random_uuid(), "partnerId" uuid not null references public."Partner"(id),
  event text not null, amount integer not null, currency text not null, status text not null,
  "createdAt" timestamptz not null default now()
);
grant select, insert on public."Partner" to ci_api;
grant select on public."AdminIdentity", public."PartnerKyc", public."Commission" to ci_api;
