-- CI disposable only, after candidate SQL.
set role service_role;
update public."User" set username='JB-MENDOMO' where id='candidate';
update public."User" set username='JB-MENDOMO2' where id='candidate';
do $$ begin
 begin
  insert into public."User" values('collision','jb-mendomo2');
  raise exception 'CASE_COLLISION_NOT_BLOCKED';
 exception when unique_violation then null;
 end;
 begin
  insert into public."User" values('retired','JB-MENDOMO');
  raise exception 'RETIRED_ALIAS_NOT_BLOCKED';
 exception when unique_violation then null;
 end;
 if not exists(select 1 from public."JoblyIdentityAlias" where "normalized"='jb-mendomo' and "retiredAt" is not null) then raise exception 'ALIAS_NOT_RETIRED'; end if;
end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claims','{"app_metadata":{"jobly_activation_pending":true}}',false);
do $$ begin if (select count(*) from public."User")<>0 then raise exception 'PENDING_ACCESS_LEAK'; end if; end $$;
select set_config('request.jwt.claims','{"app_metadata":{}}',false);
do $$ begin
 if (select count(*) from public."User")<>2 then raise exception 'HISTORICAL_ACCESS_REGRESSION'; end if;
 if has_table_privilege('authenticated','public."JoblyManagedActivation"','SELECT') then raise exception 'ACTIVATION_TABLE_EXPOSED'; end if;
 if has_table_privilege('authenticated','public."JoblyIdentityAlias"','SELECT') then raise exception 'ALIAS_TABLE_EXPOSED'; end if;
end $$;
reset role;
select 'JOBLY_MANAGED_ACTIVATION_SCHEMA_SMOKE_OK' as result;
