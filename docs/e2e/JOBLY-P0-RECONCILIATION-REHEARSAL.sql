-- JOBLY-PROD only: REVIEWED REHEARSAL, NEVER AUTO APPLY AS A MIGRATION.
-- 07/12/2026, candidate 1e22e718. Run entire script in one session, fail fast.
-- ROLLBACK mandatory. Permanent execution requires separate reviewed migration,
-- actual external backup and isolated restoration, plus refreshed preconditions.
-- Reused recruiter migration 20261002100000 and exact E2E function definition.
BEGIN;
SET LOCAL lock_timeout='1500ms'; SET LOCAL statement_timeout='20s';
DO $$ BEGIN
IF md5(pg_get_functiondef('public.register_jobly_device_session(text,uuid,text,text,text)'::regprocedure)) <> '27dab49dc7782d293537dcb74a78ede1' THEN RAISE EXCEPTION 'unexpected PROD function'; END IF;
IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='RecruiterJob' AND column_name IN ('distributionScope','targetCountryCodes')) THEN RAISE EXCEPTION 'unexpected column state'; END IF;
IF EXISTS (SELECT 1 FROM public."UserDeviceSession" GROUP BY "authSessionId" HAVING count(*)>1) THEN RAISE EXCEPTION 'duplicate session'; END IF;
IF NOT EXISTS(SELECT 1 FROM pg_indexes WHERE schemaname='public' AND tablename='UserDeviceSession' AND indexname='UserDeviceSession_authSessionId_key' AND indexdef LIKE 'CREATE UNIQUE INDEX%') THEN RAISE EXCEPTION 'missing unique session index'; END IF;
END $$;
alter table public."RecruiterJob"
  add column if not exists "distributionScope" text not null default 'LOCAL',
  add column if not exists "targetCountryCodes" text[] not null default '{}';

update public."RecruiterJob"
set "distributionScope" = 'LOCAL'
where "distributionScope" is null;

do $$ begin
  alter table public."RecruiterJob"
    add constraint "RecruiterJob_distributionScope_check"
    check ("distributionScope" in ('LOCAL','COUNTRIES','AFRICA'));
exception when duplicate_object then null;
end $$;

create index if not exists "RecruiterJob_distributionScope_idx"
  on public."RecruiterJob" ("distributionScope");

create index if not exists "RecruiterJob_countryCode_idx"
  on public."RecruiterJob" ("countryCode");
CREATE OR REPLACE FUNCTION public.register_jobly_device_session(p_auth_user_id text, p_auth_session_id uuid, p_device_id text, p_device_label text, p_user_agent text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_user_id text;
  v_existing public."UserDeviceSession"%rowtype;
  v_by_session public."UserDeviceSession"%rowtype;
  v_registered_device_id text := p_device_id;
  v_revoked text[];
  v_current_revoked timestamptz;
begin
  if p_auth_user_id is null or p_auth_session_id is null
     or p_device_id is null or length(p_device_id) < 1 or length(p_device_id) > 160 then
    return jsonb_build_object('registered', false, 'allowed', false, 'reason', 'INVALID_DEVICE');
  end if;

  select "id" into v_user_id
  from public."User"
  where "authUserId" = p_auth_user_id
  limit 1;

  if v_user_id is null then
    return jsonb_build_object('registered', false, 'allowed', true, 'reason', 'USER_NOT_PROVISIONED');
  end if;

  -- Serialize registrations both by user and by Auth session. A single verified
  -- Auth session must never be represented by two device rows, even if two
  -- requests race while sending different client device identifiers.
  perform pg_advisory_xact_lock(hashtextextended(v_user_id, 0));
  perform pg_advisory_xact_lock(hashtextextended(p_auth_session_id::text, 0));

  -- Idempotency is keyed first by the immutable Auth session ID. Keep its
  -- original device identity if a later request supplies a different ID.
  select * into v_by_session
  from public."UserDeviceSession"
  where "authSessionId" = p_auth_session_id
  for update;

  if found then
    if v_by_session."userId" <> v_user_id then
      return jsonb_build_object('registered', false, 'allowed', false, 'reason', 'SESSION_OWNER_MISMATCH');
    end if;

    if v_by_session."revokedAt" is not null then
      return jsonb_build_object('registered', true, 'allowed', false, 'reason', 'DEVICE_REVOKED');
    end if;

    v_registered_device_id := v_by_session."deviceId";
    update public."UserDeviceSession"
      set "lastSeenAt" = case
            when "lastSeenAt" < now() - interval '5 minutes' then now()
            else "lastSeenAt"
          end,
          "deviceLabel" = left(coalesce(nullif(trim(p_device_label), ''), "deviceLabel"), 100),
          "userAgent" = left(coalesce(p_user_agent, "userAgent"), 1000)
    where "id" = v_by_session."id";
  else
    select * into v_existing
    from public."UserDeviceSession"
    where "userId" = v_user_id and "deviceId" = p_device_id
    for update;

    if found then
      if exists (select 1 from auth.sessions where id = v_existing."authSessionId") then
        return jsonb_build_object('registered', true, 'allowed', false, 'reason', 'DEVICE_SESSION_REPLACED');
      end if;

      update public."UserDeviceSession"
        set "authSessionId" = p_auth_session_id,
            "deviceLabel" = left(coalesce(nullif(trim(p_device_label), ''), 'Appareil'), 100),
            "userAgent" = left(coalesce(p_user_agent, ''), 1000),
            "createdAt" = now(),
            "lastSeenAt" = now(),
            "revokedAt" = null
      where "id" = v_existing."id";
    else
      insert into public."UserDeviceSession"
        ("userId", "authSessionId", "deviceId", "deviceLabel", "userAgent")
      values (v_user_id, p_auth_session_id, p_device_id,
              left(coalesce(nullif(trim(p_device_label), ''), 'Appareil'), 100),
              left(coalesce(p_user_agent, ''), 1000));
    end if;
  end if;

  with ranked as (
    select "id",
           row_number() over (order by "createdAt" desc, "lastSeenAt" desc, "id" desc) as position
    from public."UserDeviceSession"
    where "userId" = v_user_id and "revokedAt" is null
  )
  update public."UserDeviceSession" as sessions
    set "revokedAt" = now()
  from ranked
  where sessions."id" = ranked."id" and ranked.position > 3;

  select "revokedAt" into v_current_revoked
  from public."UserDeviceSession"
  where "userId" = v_user_id
    and "deviceId" = v_registered_device_id
    and "authSessionId" = p_auth_session_id;

  select coalesce(array_agg("deviceId"), array[]::text[]) into v_revoked
  from public."UserDeviceSession"
  where "userId" = v_user_id
    and "revokedAt" is not null
    and "revokedAt" > now() - interval '2 minutes';

  return jsonb_build_object(
    'registered', true,
    'allowed', v_current_revoked is null,
    'activeDeviceLimit', 3,
    'revokedDeviceIds', v_revoked
  );
end;
$function$;
DO $$ BEGIN
IF md5(pg_get_functiondef('public.register_jobly_device_session(text,uuid,text,text,text)'::regprocedure)) <> '59f5fb0a1c154914fd30a7be5117df76' THEN RAISE EXCEPTION 'RPC mismatch'; END IF;
IF has_function_privilege('anon','public.register_jobly_device_session(text,uuid,text,text,text)','EXECUTE') OR has_function_privilege('authenticated','public.register_jobly_device_session(text,uuid,text,text,text)','EXECUTE') OR NOT has_function_privilege('service_role','public.register_jobly_device_session(text,uuid,text,text,text)','EXECUTE') THEN RAISE EXCEPTION 'ACL mismatch'; END IF;
IF (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='RecruiterJob' AND column_name IN ('distributionScope','targetCountryCodes') AND is_nullable='NO')<>2 THEN RAISE EXCEPTION 'columns mismatch'; END IF;
IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public."RecruiterJob"'::regclass AND conname='RecruiterJob_distributionScope_check' AND convalidated) THEN RAISE EXCEPTION 'constraint missing'; END IF;
IF (SELECT count(*) FROM pg_indexes WHERE schemaname='public' AND tablename='RecruiterJob' AND indexname IN ('RecruiterJob_distributionScope_idx','RecruiterJob_countryCode_idx'))<>2 THEN RAISE EXCEPTION 'index mismatch'; END IF;
IF EXISTS(SELECT 1 FROM public."RecruiterJob" WHERE "distributionScope"<>'LOCAL' OR cardinality("targetCountryCodes")<>0) THEN RAISE EXCEPTION 'existing rows not preserved with expected defaults'; END IF;
END $$;
SELECT 'JOBLY_P0_RECONCILIATION_REHEARSAL_OK' AS verdict,(SELECT count(*) FROM public."RecruiterJob") AS recruiter_jobs,(SELECT count(*) FROM public."UserDeviceSession") AS device_rows;
ROLLBACK;
