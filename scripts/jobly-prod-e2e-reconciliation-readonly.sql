-- JOBLY E2E/PROD reconciliation inventory. Run separately on each project.
-- Read only; no application rows, credentials, messages, CVs, or personal identifiers.
-- Compare kind/name keys and signatures offline. No automatic promotion.
BEGIN TRANSACTION READ ONLY;
SELECT 'table' AS kind,c.relname AS name,
       concat(c.relrowsecurity,'|',c.relforcerowsecurity) AS signature
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relkind IN ('r','p')
UNION ALL
SELECT 'column',table_name||'.'||column_name,
       md5(jsonb_build_array(data_type,udt_name,is_nullable,column_default,character_maximum_length,numeric_precision,numeric_scale,datetime_precision)::text)
FROM information_schema.columns WHERE table_schema='public'
UNION ALL
SELECT 'policy',schemaname||'.'||tablename||'.'||policyname,
       md5(jsonb_build_array(permissive,roles,cmd,qual,with_check)::text)
FROM pg_policies WHERE schemaname IN ('public','storage')
UNION ALL
SELECT 'bucket',id,md5(jsonb_build_array(public,file_size_limit,allowed_mime_types)::text)
FROM storage.buckets
UNION ALL
SELECT 'rpc',p.proname||'('||pg_get_function_identity_arguments(p.oid)||')',
       md5(pg_get_functiondef(p.oid))
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public' AND p.prokind IN ('f','p')
AND NOT EXISTS(SELECT 1 FROM pg_depend d WHERE d.classid='pg_proc'::regclass AND d.objid=p.oid AND d.deptype='e')
UNION ALL
SELECT 'constraint',c.relname||':'||con.contype::text||':'||md5(pg_get_constraintdef(con.oid)),con.convalidated::text
FROM pg_constraint con JOIN pg_class c ON c.oid=con.conrelid
JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public'
UNION ALL
SELECT 'grant',c.relname||'.'||r.rolname||'.'||p.privilege,'true'
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
CROSS JOIN pg_roles r CROSS JOIN (VALUES ('SELECT'),('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE'),('REFERENCES'),('TRIGGER')) p(privilege)
WHERE n.nspname='public' AND c.relkind IN ('r','p') AND r.rolname IN ('anon','authenticated','service_role')
AND has_table_privilege(r.oid,c.oid,p.privilege)
UNION ALL
SELECT 'index',t.relname||':'||md5(regexp_replace(pg_get_indexdef(ix.indexrelid,0,true),'^(CREATE (UNIQUE )?INDEX) .+? ON ','\1 <name> ON ')),concat(ix.indisunique,'|',ix.indisprimary,'|',ix.indisvalid)
FROM pg_index ix JOIN pg_class t ON t.oid=ix.indrelid JOIN pg_namespace n ON n.oid=t.relnamespace WHERE n.nspname='public'
UNION ALL
SELECT 'country',code,md5(jsonb_build_array(name,flag,region,primary_languages,enabled)::text)
FROM public."JoblyCountry"
UNION ALL
SELECT 'language',code,md5(jsonb_build_array(name,native_name,enabled,matching_enabled,region,scope)::text)
FROM public."JoblyLanguage"
UNION ALL
SELECT 'source',md5(jsonb_build_array(name,baseurl,country,language)::text),
       md5(jsonb_build_array(searchurl,active,discoverystatus,ingestionmode,adapterkey,feedurl,maxitems,staleafterhours,requesttimeoutms)::text)
FROM public."JobSource"
ORDER BY 1,2;
-- Counts only: differences here are expected and never a reason to synchronize accounts.
SELECT 'User' AS object,count(*) AS total FROM public."User"
UNION ALL SELECT 'Application',count(*) FROM public."Application"
UNION ALL SELECT 'Job',count(*) FROM public."Job"
UNION ALL SELECT 'Payment',count(*) FROM public."Payment"
UNION ALL SELECT 'JiaConversation',count(*) FROM public."JiaConversation"
UNION ALL SELECT 'JiaConversationMessage',count(*) FROM public."JiaConversationMessage"
UNION ALL SELECT 'auth.users',count(*) FROM auth.users
UNION ALL SELECT 'JobSource active',count(*) FROM public."JobSource" WHERE active;
ROLLBACK;
