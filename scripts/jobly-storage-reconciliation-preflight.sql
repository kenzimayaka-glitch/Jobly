-- Read-only storage preflight. Run on JOBLY-PROD separately from E2E.
-- No object names or contents, no direct writes to storage metadata.
-- This inventory does not authorize changing buckets; use the supported Storage API
-- after application contract tests, backup/restore and owner-approved release.
WITH target(id,max_bytes,mimes) AS (
 VALUES
 ('jobly-events',10485760::bigint,ARRAY['image/jpeg','image/png','image/webp','image/gif','application/pdf','video/mp4']),
 ('mobility-documents',10485760::bigint,ARRAY['application/pdf','image/jpeg','image/png','image/webp']),
 ('recruitment-listings',52428800::bigint,ARRAY['application/pdf','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/html','image/jpeg']),
 ('talent-cvs',3145728::bigint,ARRAY['application/pdf']),
 ('profile-photos-private',5242880::bigint,ARRAY['image/jpeg','image/png','image/webp','image/gif'])
)
SELECT t.id,b.id IS NOT NULL AS bucket_exists,b.public,
 b.file_size_limit AS current_limit,t.max_bytes AS proposed_limit,
 b.allowed_mime_types AS current_mimes,t.mimes AS proposed_mimes,
 count(o.id)::int AS objects,
 count(o.id) FILTER (WHERE
   CASE WHEN o.metadata->>'size' ~ '^[0-9]+$'
        THEN (o.metadata->>'size')::numeric>t.max_bytes
             OR (o.metadata->>'size')::numeric<0 ELSE true END
   OR coalesce(o.metadata->>'mimetype'=ANY(t.mimes),false)=false)::int AS incompatible
FROM target t LEFT JOIN storage.buckets b ON b.id=t.id
LEFT JOIN storage.objects o ON o.bucket_id=b.id
GROUP BY t.id,b.id,b.public,b.file_size_limit,t.max_bytes,b.allowed_mime_types,t.mimes
ORDER BY t.id;

-- Release exclusions:
-- Existing public profile-photos is not in this plan. Preserve its objects and
-- legacy URLs until consent and migration of media are independently verified.
-- Before configuring private photos, qualify the paired Identity V2/consent
-- routes, object policies, signed URLs, upload and access denial in an isolated preview.
-- Existing object compatibility alone is NOT proof future permitted uploads are safe.

-- Verify legacy references against the owner-bound CV route without exposing paths.
-- A missing/invalid reference blocks promotion; never rewrite or delete user files here.
SELECT count(*) FILTER (WHERE u."cvOriginalStoragePath" IS NOT NULL)::int AS referenced,
 count(*) FILTER (WHERE u."cvOriginalStoragePath" IS NOT NULL AND (
   coalesce(u."authUserId"::text,'')=''
   OR left(u."cvOriginalStoragePath",length(u."authUserId"::text)+1)<>u."authUserId"::text||'/'
   OR substring(u."cvOriginalStoragePath" from length(u."authUserId"::text)+2)
      !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]pdf$'
 ))::int AS invalid_path,
 count(*) FILTER (WHERE u."cvOriginalStoragePath" IS NOT NULL AND NOT EXISTS (
   SELECT 1 FROM storage.objects o WHERE o.bucket_id='talent-cvs' AND o.name=u."cvOriginalStoragePath"
 ))::int AS missing_object
FROM public."User" u;
