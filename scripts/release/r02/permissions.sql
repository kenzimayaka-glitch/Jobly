-- Verify effective privileges after inherited ACLs, not just explicit grants.
do $acl$
declare
 role_name text;
 relation regclass;
 fn regprocedure;
begin
 foreach relation in array array['public.jobly_detail_views'::regclass,'public.jobly_direct_receipts'::regclass] loop
   if not (select relrowsecurity from pg_class where oid=relation) then raise exception 'RLS missing'; end if;
   foreach role_name in array array['anon','authenticated'] loop
     if has_table_privilege(role_name,relation,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
        or has_any_column_privilege(role_name,relation,'SELECT,INSERT,UPDATE,REFERENCES')
     then raise exception 'APPLY04 table access: % %',role_name,relation; end if;
   end loop;
   if not has_table_privilege('service_role',relation,'SELECT')
      or not has_table_privilege('service_role',relation,'INSERT')
      or has_table_privilege('service_role',relation,'UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
   then raise exception 'Service grants: %',relation; end if;
 end loop;
 foreach fn in array array['public.jobly_view_counts(uuid)'::regprocedure,
                          'public.jobly_android_offer(uuid,uuid,text,text,text,text,integer,uuid)'::regprocedure] loop
   if (select prosecdef from pg_proc where oid=fn) or has_function_privilege('anon',fn,'EXECUTE')
      or has_function_privilege('authenticated',fn,'EXECUTE')
      or not has_function_privilege('service_role',fn,'EXECUTE')
   then raise exception 'APPLY04 RPC access: %',fn; end if;
 end loop;
end $acl$;
begin;
set local role anon;
do $denied$
begin
 begin
   perform document from public.jobly_direct_receipts;
   raise exception 'anon read allowed';
 exception when insufficient_privilege then null;
 end;
 begin
   perform public.jobly_android_offer(gen_random_uuid(),gen_random_uuid(),'render',null,null,null,0,null);
   raise exception 'anon submission allowed';
 exception when insufficient_privilege then null;
 end;
end $denied$;
set local role authenticated;
do $denied$
begin
 begin
   perform document from public.jobly_direct_receipts;
   raise exception 'authenticated read allowed';
 exception when insufficient_privilege then null;
 end;
 begin
   perform public.jobly_view_counts(gen_random_uuid());
   raise exception 'authenticated view counts allowed';
 exception when insufficient_privilege then null;
 end;
end $denied$;
rollback;
