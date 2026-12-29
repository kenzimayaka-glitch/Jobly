create role service_role;
create role authenticated;
create role anon;
\ir ../../supabase/migrations/20261229021500_jobly_discovery_windows.sql
begin;
do $$
declare r record; t uuid; n integer;
begin
  assert not has_function_privilege('authenticated','public.jobly_discovery_take(text,text[],integer,boolean)','execute');
  assert not has_function_privilege('anon','public.jobly_discovery_finish(text,text,uuid,jsonb,text)','execute');
  assert has_function_privilege('service_role','public.jobly_discovery_take(text,text[],integer,boolean)','execute');
  assert not exists(select from public.jobly_discovery_take('CM',array['local'],2,false));
  insert into jobly_discovery.windows(market,source_key,approval_ref,authorized_until,max_detail,min_interval)
    select 'CM',k,'offline',now()+case when k='expired' then interval '-1 hour' else interval '2 days' end,4,interval '6 hours'
      from unnest(array['local','other','expired']) k;
  assert not exists(select from public.jobly_discovery_take('CM',array['expired'],2,false));
  select * into strict r from public.jobly_discovery_take('CM',array['local','other'],1,true);
  assert r.token is null and r.k='local';
  select * into strict r from public.jobly_discovery_take('CM',array['local','other'],1,false);
  assert r.token is not null and r.k='local' and r.cap=4;
  assert not exists(select from public.jobly_discovery_take('CM',array['other'],2,false));
  assert not public.jobly_discovery_finish('CM','local',gen_random_uuid(),'{}','DONE');
  assert public.jobly_discovery_finish('CM','local',r.token,'{"offset":4}','MORE');
  assert not public.jobly_discovery_finish('CM','local',r.token,'{}','DONE');
  update jobly_discovery.slots set next_at=now()-interval '1 day';
  update jobly_discovery.windows set next_at=now()-interval '1 day';
  select * into strict r from public.jobly_discovery_take('CM',array['local','other'],1,false);
  assert r.k='other';
  update jobly_discovery.slots set next_at=now()-interval '1 day';
  select * into strict r from public.jobly_discovery_take('CM',array['local'],1,false);
  assert (r.state->>'offset')::int=4;
  assert public.jobly_discovery_finish('CM','local',r.token,'{}','RETRY');
  assert (select checkpoint='{"offset":4}'::jsonb and failures=1 from jobly_discovery.windows where source_key='local');
  raise notice 'JOBLY_OK grants hold expiry preview replay token rotation cursor retry';
end $$;
rollback;
