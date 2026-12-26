-- Jobly only. Apply atomically before exposing the opportunity ranking update.
-- Never infer a creation or completion date for historical missions.
set local lock_timeout = '4s';

create table public."AuditLog" (
  id text primary key default gen_random_uuid()::text,
  "userId" text references public."User"(id) on delete set null,
  action text not null,
  "entityType" text not null,
  "entityId" text,
  metadata jsonb,
  "createdAt" timestamptz not null default now()
);
alter table public."AuditLog" enable row level security;
revoke all on table public."AuditLog" from public, anon, authenticated, service_role;
grant select, insert on table public."AuditLog" to service_role;

create index jobly_audit_user_entity_recent on public."AuditLog"
  ("userId", "entityType", "createdAt" desc, id desc);

alter table public."CareerMission"
  add column "createdAt" timestamptz,
  add column "updatedAt" timestamptz;

alter table public."CareerMission"
  alter column "createdAt" set default now(),
  alter column "updatedAt" set default now();

notify pgrst, 'reload schema';
