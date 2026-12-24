-- Explicit post-deployment operation ONLY. Do not run on PROD until the signed APK,
-- endpoint, sender and isolated delivery acceptance have passed and activation is approved.
-- Put the dedicated high-entropy JOBLY_NOTIFICATIONS_CRON_SECRET in server environment
-- and in Vault as jobly_notifications_cron_secret via secure connection. Never commit it.
-- A Vercel daily fallback exists; this 5-minute schedule is optional and consumes normal free-plan quotas.
do $$ begin
 if current_database() is null or not exists(select 1 from pg_extension where extname='pg_cron') or
    not exists(select 1 from pg_extension where extname='pg_net') or
    not exists(select 1 from pg_extension where extname='supabase_vault') then
    raise exception 'Missing required scheduler extensions';
 end if;
 if (select count(*) from vault.secrets where name='jobly_notifications_cron_secret') <> 1 then
    raise exception 'Secure scheduler configuration incomplete';
 end if;
 if exists(select 1 from cron.job where jobname='jobly-notifications-360') then
    raise exception 'Existing scheduler; inspect instead of creating a duplicate';
 end if;
end $$;
select cron.schedule('jobly-notifications-360','*/5 * * * *',$job$
 select net.http_get(
   url:='https://jobly-c0651.vercel.app/api/cron/jobly-notifications',
   headers:=jsonb_build_object('Authorization','Bearer '||(select decrypted_secret from vault.decrypted_secrets where name='jobly_notifications_cron_secret')),
   timeout_milliseconds:=60000
 );
$job$);
-- Verify only request IDs, HTTP response codes and timestamps; do not expose Vault content.
-- A cron job success proves dispatch only, not FCM receipt or successful worker results.
