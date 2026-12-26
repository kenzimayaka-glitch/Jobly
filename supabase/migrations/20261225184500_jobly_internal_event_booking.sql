-- Private attendance records. Only the authenticated server route supplies the actor.
begin;
set local lock_timeout = '4s';
alter table public."Event" add column if not exists "registrationCapacity" integer
    check ("registrationCapacity" between 1 and 1000000);
create table if not exists public."JoblyEventBooking" (
    "eventId" text not null references public."Event"(id) on delete cascade,
    "userId" text not null references public."User"(id) on delete cascade,
    "registeredAt" timestamptz not null default now(),
    primary key ("eventId", "userId")
);
create index if not exists jobly_event_booking_by_user on public."JoblyEventBooking" ("userId", "eventId");
alter table public."JoblyEventBooking" enable row level security;
-- Supabase grants this role direct table access by default. Keep the RPC as the sole entry point.
revoke all on public."JoblyEventBooking" from public, anon, authenticated, service_role;
create or replace function public.jobly_event_booking(p_event text, p_actor text, p_action text)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public set timezone='UTC' as $$
declare
    e public."Event"%rowtype;
    enrolled boolean;
    n integer;
begin
    if p_action is null or p_action not in ('READ','REGISTER','CANCEL') then
        return jsonb_build_object('error','ACTION');
    end if;
    -- Lock in a single order. The user serializes overlapping dates, the event serializes seats.
    if p_action <> 'READ' then
        perform 1 from public."User" where id=p_actor for update;
        if not found then return jsonb_build_object('error','FORBIDDEN'); end if;
        select * into e from public."Event" where id=p_event for update;
    else
        select * into e from public."Event" where id=p_event;
    end if;
    if e.id is null or e."registrationMode" is distinct from 'INTERNAL' or e.status is distinct from 'PUBLISHED'
       or e."campaignStartAt">now() or e."campaignEndAt"<=now() or e."endAt"<=now()
    then return jsonb_build_object('error','UNAVAILABLE'); end if;
    select exists(select from public."JoblyEventBooking" where "eventId"=p_event and "userId"=p_actor) into enrolled;
    if p_action='CANCEL' and enrolled then
        delete from public."JoblyEventBooking" where "eventId"=p_event and "userId"=p_actor;
        enrolled:=false;
    end if;
    select count(*) into n from public."JoblyEventBooking" where "eventId"=p_event;
    if p_action='REGISTER' and not enrolled then
        if e."startAt"<=clock_timestamp() then return jsonb_build_object('error','CLOSED'); end if;
        if e."registrationCapacity" is not null and n>=e."registrationCapacity" then
            return jsonb_build_object('error','FULL');
        end if;
        if exists (
            select from public."JoblyEventBooking" b join public."Event" o on o.id=b."eventId"
            where b."userId"=p_actor and o.status='PUBLISHED' and o."startAt"<e."endAt" and o."endAt">e."startAt"
        ) then return jsonb_build_object('error','OVERLAP'); end if;
        insert into public."JoblyEventBooking" ("eventId","userId") values (p_event,p_actor);
        enrolled:=true;
        n:=n+1;
    end if;
    return jsonb_build_object('eventId',p_event,'registered',enrolled,
        'remaining',e."registrationCapacity"-n,'open',e."startAt">clock_timestamp());
end;
$$;
revoke all on function public.jobly_event_booking(text,text,text) from public,anon,authenticated;
grant execute on function public.jobly_event_booking(text,text,text) to service_role;
commit;
