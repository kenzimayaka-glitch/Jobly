-- Isolated E2E rehearsal only, not a migration.
begin;
set local lock_timeout='1500ms';
set local statement_timeout='20s';
do $$ begin
 if exists(select 1 from public."User" where username is not null group by lower(btrim(username)) having count(*)>1) then
  raise exception 'IDENTITY_DUPLICATES_REQUIRE_MANUAL_RECONCILIATION';
 end if;
end $$;
create unique index "User_username_normalized_v2_key" on public."User" (lower(btrim(username))) where username is not null;
select indexname,indexdef from pg_indexes where schemaname='public' and tablename='User' and indexname='User_username_normalized_v2_key';
rollback;
