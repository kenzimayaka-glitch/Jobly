-- Jobly only. Staged offline. No schedules or grants to any source are seeded here.
create schema if not exists jobly_discovery;
revoke all on schema jobly_discovery from public, anon, authenticated;
create table jobly_discovery.windows (
  market text not null check (market ~ '^[A-Z]{2}$'),
  source_key text not null check (source_key ~ '^[a-z0-9_]{1,90}$'),
  approval_ref text not null check (length(btrim(approval_ref)) between 1 and 160),
  authorized_until timestamptz not null,
  max_detail smallint not null check(max_detail between 1 and 6),
  min_interval interval not null check(min_interval >= interval '6 hours'),
  checkpoint jsonb not null default '{}' check(jsonb_typeof(checkpoint)='object' and octet_length(checkpoint::text)<=32768),
  next_at timestamptz not null default '-infinity',
  lease uuid, lease_end timestamptz, last_attempt timestamptz,
  failures int not null default 0, last_status text, primary key(market,source_key)
);
alter table jobly_discovery.windows enable row level security;
revoke all on jobly_discovery.windows from public,anon,authenticated;
create table jobly_discovery.slots(
  market text primary key, next_at timestamptz not null
);
alter table jobly_discovery.slots enable row level security;
revoke all on jobly_discovery.slots from public,anon,authenticated;

create function public.jobly_discovery_take(p_market text,p_keys text[],p_limit integer,p_preview boolean)
returns table(k text, state jsonb, token uuid, cap integer)
language plpgsql security definer set search_path='' as $$
declare
  stamp timestamptz := clock_timestamp();
  chosen text[];
begin
  if p_preview is null or p_limit is null or p_limit not between 1 and 2
    or cardinality(p_keys)>256 or p_market !~ '^[A-Z]{2}$' then raise exception 'invalid window'; end if;
  if not p_preview then
    insert into jobly_discovery.slots as s values(p_market,stamp+interval '6 hours')
    on conflict(market) do update set next_at=excluded.next_at where s.next_at<=stamp;
    if not found then return; end if;
  end if;
  select array_agg(d.source_key) into chosen from (
    select w.source_key from jobly_discovery.windows w
    where w.market=p_market and w.source_key=any(p_keys)
      and w.authorized_until>stamp+interval '60 seconds' and w.next_at<=stamp
      and (w.lease_end is null or w.lease_end<=stamp)
    order by w.last_attempt asc nulls first,array_position(p_keys,w.source_key)
    limit p_limit
  ) d;
  if p_preview then
    return query select w.source_key,w.checkpoint,null::uuid,w.max_detail::int
      from jobly_discovery.windows w where w.market=p_market and w.source_key=any(chosen);
    return;
  end if;
  if chosen is null then delete from jobly_discovery.slots where market=p_market; return; end if;
  return query update jobly_discovery.windows w set lease=gen_random_uuid(),
    lease_end=stamp+interval '60 seconds',last_attempt=stamp,last_status='IN_FLIGHT',
    next_at=stamp+w.min_interval
    where w.market=p_market and w.source_key=any(chosen) and w.authorized_until>stamp+interval '60 seconds'
    returning w.source_key,w.checkpoint,w.lease,w.max_detail::int;
end $$;

create function public.jobly_discovery_finish(p_market text,p_key text,p_token uuid,p_next jsonb,p_status text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  if p_status is null or p_status not in ('MORE','DONE','RETRY','PARTIAL') then raise exception 'invalid status'; end if;
  update jobly_discovery.windows w set
    checkpoint=case when p_status='RETRY' then w.checkpoint else p_next end,
    lease=null,lease_end=null,last_status=p_status,
    failures=case when p_status in ('RETRY','PARTIAL') then least(4,w.failures+1) else 0 end,
    next_at=case when p_status in ('RETRY','PARTIAL') then greatest(w.next_at,
      w.last_attempt + interval '6 hours' * (1 << least(2,w.failures))) else w.next_at end
    where w.market=p_market and w.source_key=p_key and w.lease=p_token
      and w.lease_end>clock_timestamp() and w.authorized_until>clock_timestamp();
  return found;
end $$;
revoke execute on function public.jobly_discovery_take(text,text[],integer,boolean),
  public.jobly_discovery_finish(text,text,uuid,jsonb,text) from public,anon,authenticated;
grant execute on function public.jobly_discovery_take(text,text[],integer,boolean),
  public.jobly_discovery_finish(text,text,uuid,jsonb,text) to service_role;
