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

insert into public."JoblyManagedActivation"("userId","authUserId","initialIdentifier",nonce,"codeDigest","codeExpiresAt","inviteExpiresAt",state) values('candidate','00000000-0000-4000-8000-000000000001','JB-MENDOMO2','fixture','fixture',now()+interval '10 minutes',now()+interval '72 hours','ACTIVE');
insert into public."AdminManagedAccount" values('candidate','SUSPENDED');
set role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","session_id":"00000000-0000-4000-8000-000000000002","app_metadata":{"jobly_managed_v2":true,"jobly_activation_pending":false}}',false);
do $$ begin if (select count(*) from public."User")<>0 then raise exception 'STALE_JWT_SUSPENSION_BYPASS'; end if; end $$;
reset role;
update public."AdminManagedAccount" set status='ACTIVE' where "userId"='candidate';
set role authenticated;
do $$ begin if (select count(*) from public."User")<>2 then raise exception 'ACTIVE_MANAGED_ACCESS_REGRESSION'; end if; end $$;
reset role;
select 'JOBLY_MANAGED_LIVE_STATUS_SMOKE_OK' as result;

set role authenticated;
do $$ begin
 if (select count(*) from storage.objects)<>1 then raise exception 'ACTIVE_STORAGE_REGRESSION'; end if;
end $$;
reset role;
update auth.users set raw_app_meta_data='{"jobly_managed_v2":true,"jobly_activation_pending":true}' where id='00000000-0000-4000-8000-000000000001';
set role authenticated;
do $$ begin
 if (select count(*) from public."User")<>0 or (select count(*) from storage.objects)<>0 then raise exception 'STALE_JWT_NATIVE_PENDING_BYPASS'; end if;
end $$;
reset role;
update auth.users set raw_app_meta_data='{"jobly_managed_v2":true}' where id='00000000-0000-4000-8000-000000000001';
delete from auth.sessions where id='00000000-0000-4000-8000-000000000002';
set role authenticated;
do $$ begin
 if (select count(*) from public."User")<>0 or (select count(*) from storage.objects)<>0 then raise exception 'REVOKED_NATIVE_SESSION_BYPASS'; end if;
 begin
  insert into storage.objects values('forbidden');
  raise exception 'REVOKED_STORAGE_WRITE_BYPASS';
 exception when insufficient_privilege then null;
 end;
end $$;
reset role;
insert into public."User" values('deleted-fixture','JB-DELETED');
delete from public."User" where id='deleted-fixture';
do $$ begin
 if not exists(select 1 from public."JoblyIdentityAlias" where "normalized"='jb-deleted' and "retiredAt" is not null) then raise exception 'DELETE_ALIAS_NOT_RETIRED'; end if;
 begin
  insert into public."User" values('recreated','jb-deleted');
  raise exception 'DELETED_ALIAS_REUSED';
 exception when unique_violation then null;
 end;
end $$;
select 'JOBLY_IDENTITY_NATIVE_STORAGE_GUARD_SMOKE_OK' as result;

-- Service RPC cannot be invoked by clients. A revoked session remains denied.
do $$ begin
 if has_function_privilege('authenticated','public.jobly_managed_session_allowed(uuid,uuid)','EXECUTE') or has_function_privilege('anon','public.jobly_managed_session_allowed(uuid,uuid)','EXECUTE') then raise exception 'SESSION_RPC_EXPOSED'; end if;
 if not has_function_privilege('service_role','public.jobly_managed_session_allowed(uuid,uuid)','EXECUTE') then raise exception 'SERVICE_RPC_MISSING'; end if;
end $$;
set role service_role;
do $$ begin
 if public.jobly_managed_session_allowed('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002') then raise exception 'REVOKED_API_SESSION_BYPASS'; end if;
end $$;
reset role;
insert into auth.sessions values('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000001',null);
set role service_role;
do $$ begin
 if not public.jobly_managed_session_allowed('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002') then raise exception 'VALID_API_SESSION_DENIED'; end if;
end $$;
reset role;
insert into auth.users values('00000000-0000-4000-8000-000000000003',now(),'{"jobly_managed_v2":true,"jobly_activation_pending":true}',null);
set role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","app_metadata":{}}',false);
do $$ begin
 if (select count(*) from public."User")<>0 or (select count(*) from storage.objects)<>0 then raise exception 'PRE_REGISTRY_PENDING_BYPASS'; end if;
end $$;
reset role;
select 'JOBLY_IDENTITY_API_SESSION_AND_PRE_REGISTRY_SMOKE_OK' as result;
