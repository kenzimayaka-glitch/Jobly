-- Small CI-only schema for the four routes. GoTrue installs its own auth schema.
-- This file is mounted exclusively in an empty PostgreSQL tmpfs, never deployed.
create extension if not exists pgcrypto;
create extension if not exists "uuid-ossp";
create role supabase_auth_admin login password 'disposable-ci-only';
create schema auth authorization supabase_auth_admin;
alter role supabase_auth_admin set search_path = auth, public;

create role ci_api nologin;
create role ci_rest login noinherit password 'disposable-ci-only';
grant ci_api to ci_rest;
create table "User" (
  id uuid primary key, "authUserId" uuid unique, role text not null default 'TALENT',
  email text not null unique, username text unique, "displayName" text,
  "firstName" text, "lastName" text, phone text, country text,
  "privacyAcceptedAt" timestamptz, "updatedAt" timestamptz,
  "aiWelcomeCredits" integer not null default 0, "aiWelcomeGrantedAt" timestamptz
);
create table "Profile" (
  id uuid primary key, "userId" uuid unique not null references "User"(id),
  "firstName" text not null, "lastName" text not null, phone text not null, country text not null
);
create table "JoblyIdentityAlias" (normalized text primary key, "retiredAt" timestamptz);
create table ci_sessions (subject uuid not null, sid uuid primary key, device text not null);
create table ci_limits (scope text not null, id text not null, hits int not null, primary key(scope,id));
grant usage on schema public to ci_api;
grant select, insert, update on "User","Profile",ci_sessions,ci_limits to ci_api;
grant select on "JoblyIdentityAlias" to ci_api;

-- Scope adapters for a single disposable run. These do not test production RLS,
-- time windows or revocation and do not replace the production RPC migrations.
create function consume_jobly_rate_limit(p_scope text, p_key_hash text, p_limit integer, p_window_seconds integer)
returns table(allowed boolean,remaining integer,retry_after_seconds integer) language sql as $$
  insert into ci_limits(scope,id,hits) values(p_scope,p_key_hash,1)
  on conflict(scope,id) do update set hits=ci_limits.hits+1
  returning hits <= p_limit, greatest(p_limit-hits,0), p_window_seconds;
$$;
create function register_jobly_device_session(
  p_auth_user_id uuid, p_auth_session_id uuid, p_device_id text, p_device_label text, p_user_agent text
) returns jsonb language plpgsql as $$
begin
  if not exists(select 1 from "User" where "authUserId"=p_auth_user_id) then
    return jsonb_build_object('allowed',false);
  end if;
  insert into ci_sessions(subject,sid,device) values(p_auth_user_id,p_auth_session_id,p_device_id) on conflict do nothing;
  return jsonb_build_object('allowed',exists(select 1 from ci_sessions where sid=p_auth_session_id and subject=p_auth_user_id));
end;
$$;
