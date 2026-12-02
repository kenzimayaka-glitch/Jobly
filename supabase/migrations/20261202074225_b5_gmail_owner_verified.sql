-- Reviewable additive patch, not a claim of live migration.
-- Apply only after isolated test and explicit migration reconciliation.
BEGIN;
ALTER TABLE public."Application" ADD COLUMN IF NOT EXISTS "sourceRecruiterUserId" text;
-- An assigned RecruiterJob is the only historical authoritative ownership proof.
UPDATE public."Application" a SET "sourceRecruiterUserId"=j."recruiterUserId"::text
FROM public."RecruiterJob" j
WHERE a."sourceType"='GMAIL' AND a."sourceRecruiterUserId" IS NULL AND a."recruiterJobId"=j.id;
-- Unknown unassigned historical owners stay NULL and denied. No guess or deletion.
CREATE UNIQUE INDEX IF NOT EXISTS "Application_gmail_owner_message_uq"
ON public."Application" ("sourceRecruiterUserId","sourceMessageId")
WHERE "sourceType"='GMAIL' AND "sourceRecruiterUserId" IS NOT NULL AND "sourceMessageId" IS NOT NULL;
COMMIT;
