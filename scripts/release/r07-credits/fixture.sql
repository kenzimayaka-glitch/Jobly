-- Minimal isolated ABI from the Jobly deployment. User.id is text, AiUsage.userId uuid.
do $$ begin
 if current_database() <> 'jobly_r07_ci' or inet_server_addr() is not null then
   raise exception 'Requires disposable runner database';
 end if;
end $$;
create role service_role nologin bypassrls;
create role ci_rest noinherit login password 'disposable-ci-only';
grant service_role to ci_rest;
alter default privileges in schema public grant all on tables to service_role;
create schema auth;
create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
create table "User" (
 id text primary key, role text not null, "authUserId" uuid not null unique, "privacyAcceptedAt" timestamptz
);
create table "AdminIdentity" (
 id text primary key default gen_random_uuid()::text, "ownerUserId" text not null,
 "authUserId" uuid not null, active boolean not null
);
create table "Subscription" (
 id text primary key default gen_random_uuid()::text, "userId" text, "productType" text, "planCode" text,
 status text, "currentPeriodStart" timestamptz, "currentPeriodEnd" timestamptz, "trialStartedAt" timestamptz,
 "trialEndsAt" timestamptz, "createdAt" timestamptz default now()
);
create table "PromoRedemption" (userid text, producttype text, grantedplan text, startsat timestamptz, endsat timestamptz, revokedat timestamptz);
create table "AiUsage" (
 id text primary key, "userId" uuid not null, "planCode" text not null, operation text not null,
 credits integer not null check (credits > 0), provider text not null, model text, "requestHash" text not null,
 "latencyMs" integer, success boolean not null, "createdAt" timestamptz not null default now()
);
alter table "AiUsage" enable row level security;
create table "JiaIntelligenceTrace" (
 id uuid primary key default gen_random_uuid(), "userId" text, "actorRole" text, "entityType" text,
 "entityId" text, confidence text, evidence jsonb, metadata jsonb, stage text, title text, content text,
 "sourceType" text, "sourceRef" text, status text, "parentId" uuid
);
create table "AuditLog" ("userId" text, action text, "entityType" text, metadata jsonb);
