\set ON_ERROR_STOP on
CREATE TABLE public."RecruiterJob"(id uuid PRIMARY KEY,"recruiterUserId" uuid NOT NULL);
CREATE TABLE public."Application"(id uuid PRIMARY KEY,"recruiterJobId" uuid,"sourceType" text,"sourceMessageId" text);
INSERT INTO public."RecruiterJob" VALUES ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002');
INSERT INTO public."Application" VALUES ('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001','GMAIL','same'),('00000000-0000-0000-0000-000000000004',NULL,'GMAIL','unknown');
\ir b5-gmail-owner-patch.sql
\ir b5-gmail-owner-patch.sql
DO $$ BEGIN
 IF (SELECT "sourceRecruiterUserId" FROM public."Application" WHERE "sourceMessageId"='same') <> '00000000-0000-0000-0000-000000000002' THEN RAISE EXCEPTION 'backfill'; END IF;
 IF EXISTS(SELECT 1 FROM public."Application" WHERE "sourceMessageId"='unknown' AND "sourceRecruiterUserId" IS NOT NULL) THEN RAISE EXCEPTION 'unverified owner'; END IF;
 INSERT INTO public."Application"(id,"sourceType","sourceMessageId","sourceRecruiterUserId") VALUES ('00000000-0000-0000-0000-000000000005','GMAIL','same','00000000-0000-0000-0000-000000000009');
 BEGIN
 INSERT INTO public."Application"(id,"sourceType","sourceMessageId","sourceRecruiterUserId") VALUES ('00000000-0000-0000-0000-000000000006','GMAIL','same','00000000-0000-0000-0000-000000000002');
 RAISE EXCEPTION 'duplicate accepted';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;
END $$;
