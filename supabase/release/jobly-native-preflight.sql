-- Read-only capability report for Android native rollout. No user records.
with required as (
 select to_regclass('public.jobly_detail_views') as views_table,
        to_regclass('public.jobly_direct_receipts') as receipts_table,
        to_regprocedure('public.jobly_android_offer(uuid,uuid,text,text,text,text,integer,uuid)') as submit_rpc,
        to_regprocedure('public.jobly_view_counts(uuid)') as views_rpc
), tables as (
 select rel from required cross join lateral unnest(array[views_table,receipts_table]) as r(rel)
), functions as (
 select proc from required cross join lateral unnest(array[submit_rpc,views_rpc]) as p(proc)
)
select views_table is not null as views,
       receipts_table is not null as receipts,
       submit_rpc is not null as submit,
       views_rpc is not null as counts,
       exists(select 1 from storage.buckets where id='talent-cvs' and not public) as private_cv,
       to_regprocedure('public.create_application_with_quota(uuid,integer,jsonb)') is not null as quota,
       to_regprocedure('public.recruitment360_lot7_submit_review(uuid,text,text,integer,integer,integer,boolean,text)') is not null as review,
       (select count(*)=2 from tables join pg_class on oid=rel where relrowsecurity
          and not has_table_privilege('anon',rel,'SELECT,INSERT,UPDATE,DELETE')
          and not has_table_privilege('authenticated',rel,'SELECT,INSERT,UPDATE,DELETE')
          and has_table_privilege('service_role',rel,'INSERT')
          and has_table_privilege('service_role',rel,'SELECT')) as table_access,
       (select count(*)=2 from functions where has_function_privilege('service_role',proc,'EXECUTE')
          and not has_function_privilege('anon',proc,'EXECUTE')
          and not has_function_privilege('authenticated',proc,'EXECUTE')) as rpc_access
from required;