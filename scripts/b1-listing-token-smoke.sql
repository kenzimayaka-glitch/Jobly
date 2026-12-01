-- Actual existing token migration on a throwaway PostgreSQL schema.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE TABLE public."RecruitmentAnnouncementVersion"(id uuid PRIMARY KEY,"recruitmentId" uuid,status text);
CREATE TABLE public."RecruitmentRole"("recruitmentId" uuid,"userId" text,role text);
CREATE TABLE public."RecruitmentListingPublicLink"(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),"versionId" uuid,"tokenHash" text,"expiresAt" timestamptz,"createdByUserId" text,"revokedAt" timestamptz);
CREATE TABLE public."RecruitmentListingImmutableBlock"("versionId" uuid PRIMARY KEY);
-- Stub upstream listing assembly; proves token gate, not full PDF generation.
CREATE FUNCTION public.recruitment360_lot11_get_official_listing(uuid) RETURNS jsonb LANGUAGE sql AS $$ SELECT jsonb_build_object('recruitmentId',$1) $$;
\ir ../supabase/migrations/20261001231915_recruitment360_lot11_public_link_stage_v2.sql
BEGIN;
INSERT INTO public."RecruitmentAnnouncementVersion" VALUES('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222','PUBLISHED');
INSERT INTO public."RecruitmentRole" VALUES('22222222-2222-4222-8222-222222222222','owner','OWNER');
DO $$ DECLARE a jsonb; b jsonb; t text; BEGIN
 BEGIN PERFORM public.recruitment360_lot11_create_public_link_v2('11111111-1111-4111-8111-111111111111','foreign',1,'CV','SOBRE'); RAISE EXCEPTION 'foreign accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 a:=public.recruitment360_lot11_create_public_link_v2('11111111-1111-4111-8111-111111111111','owner',1,'CV','SOBRE');
 t:=a->>'token'; IF public.recruitment360_lot11_get_public_listing(t) IS NULL THEN RAISE EXCEPTION 'valid denied'; END IF;
 IF public.recruitment360_lot11_get_public_listing('unknown') IS NOT NULL THEN RAISE EXCEPTION 'unknown accepted'; END IF;
 b:=public.recruitment360_lot11_create_public_link_v2('11111111-1111-4111-8111-111111111111','owner',1,'TEST','SOBRE');
 IF public.recruitment360_lot11_get_public_listing(t) IS NOT NULL THEN RAISE EXCEPTION 'revoked accepted'; END IF;
 t:=b->>'token'; IF public.recruitment360_lot11_get_public_listing(t)->'publicLink'->>'stage' IS DISTINCT FROM 'TEST' THEN RAISE EXCEPTION 'stage lost'; END IF;
 UPDATE public."RecruitmentListingPublicLink" SET "expiresAt"=now()-interval '1 second' WHERE id=(b->>'linkId')::uuid;
 IF public.recruitment360_lot11_get_public_listing(t) IS NOT NULL THEN RAISE EXCEPTION 'expired accepted'; END IF;
 IF NOT has_function_privilege('anon','public.recruitment360_lot11_get_public_listing(text)','EXECUTE') OR has_function_privilege('anon','public.recruitment360_lot11_create_public_link_v2(uuid,text,integer,text,text)','EXECUTE') THEN RAISE EXCEPTION 'grant mismatch'; END IF;
END $$;
ROLLBACK;
SELECT 'B1 token gate PASS';
