-- Run only on the isolated PostgreSQL service for this workflow.
\set ON_ERROR_STOP on
do $$
begin
  if current_database() <> 'jobly_event_concurrency_test' or
     exists(select from pg_catalog.pg_tables where schemaname='public') then
    raise exception 'An empty Jobly concurrency database is required';
  end if;
end $$;
\ir jobly-events-isolated.sql

-- Exclude the original a/b sessions. Every new race has its own actors.
insert into public."User" (id) values ('seat-a'), ('seat-b'), ('retry'), ('slot'), ('rollback-a'), ('rollback-b');
insert into public."Event" (
  id, status, "registrationMode", "campaignStartAt", "campaignEndAt", "startAt", "endAt", "registrationCapacity"
)
select event_id, 'PUBLISHED', 'INTERNAL', now()-interval '1 day', now()+interval '3 days',
       now()+start_in, now()+end_in, 1
from (values
 ('last-seat',interval '24 hours',interval '26 hours'),
 ('same-request',interval '24 hours',interval '26 hours'),
 ('slot-a',interval '24 hours',interval '26 hours'),
 ('slot-b',interval '25 hours',interval '27 hours'),
 ('slot-next',interval '26 hours',interval '28 hours'),
 ('rollback-seat',interval '24 hours',interval '26 hours')
) as cases(event_id,start_in,end_in);
