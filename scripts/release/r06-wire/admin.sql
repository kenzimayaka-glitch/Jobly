-- Private R06 harness only. No alteration to Jobly schemas outside the ephemeral container.
do $$ begin
  if current_database() <> 'jobly_r06_ci' or inet_server_addr() is not null then
    raise exception 'Only the disposable R06 database is allowed';
  end if;
end $$;
alter type public."UserRole" add value if not exists 'ADMIN';

-- Columns used from 20261106101400_admin_360_workspaces.sql.
-- Authentication is a local fixture; there is no auth.users service in this container.
create table if not exists public."AdminIdentity" (
  id text primary key default ('admin_' || replace(gen_random_uuid()::text, '-', '')),
  "ownerUserId" text unique not null references public."User"(id) on delete cascade,
  "authUserId" uuid unique not null,
  active boolean not null default true,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create unique index if not exists "AdminIdentity_single_active_root_idx"
  on public."AdminIdentity"(active) where active;

-- 20260918225000_jia_ceo_intelligence_core.sql. The reduced R06 User.id is text,
-- so use UUID adminUserId without a cross-type FK. The test checks the owner on every row.
create table if not exists public."CEOAuditLog" (
  id uuid primary key default gen_random_uuid(),
  "adminUserId" uuid not null,
  action text not null,
  endpoint text,
  metadata jsonb not null default '{}'::jsonb,
  "createdAt" timestamptz not null default now()
);
alter table public."AdminIdentity" enable row level security;
alter table public."CEOAuditLog" enable row level security;
revoke all on public."AdminIdentity",public."CEOAuditLog" from public,anon,authenticated;
grant select,insert on public."AdminIdentity",public."CEOAuditLog" to service_role;
