-- One short-lived, server-only slot for the licensed Cameroon remote pilot.
create table public."JoblyRemotePilotCM" (
  id smallint primary key check (id=1),
  reserved_at timestamptz not null,
  next_at timestamptz not null,
  state text not null check(state in ('LOCKED','READY','EMPTY','HOLD','THROTTLED')),
  until_at timestamptz,
  item jsonb,
  check(next_at >= reserved_at + interval '23 hours'),
  check((state='READY' and item is not null and jsonb_typeof(item)='object'
    and octet_length(item::text)<=16000 and until_at is not null and until_at>reserved_at
    and until_at<=reserved_at+interval '24 hours')
   or (state<>'READY' and item is null and until_at is null))
);
alter table public."JoblyRemotePilotCM" enable row level security;
revoke all on table public."JoblyRemotePilotCM" from public,anon,authenticated;
grant select,insert,update on table public."JoblyRemotePilotCM" to service_role;
