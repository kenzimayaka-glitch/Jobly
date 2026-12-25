-- Synthetic input for the upstream listing assembler only. The token checks,
-- public filters, display rules, errata, pass funding query and API are real.
create function public.recruitment360_lot11_get_official_listing(uuid) returns jsonb language sql as $$
 select jsonb_build_object('recruitmentId',$1,'listing',jsonb_build_object('versionId','11111111-1111-4111-8111-111111111111','title','Design','versionNumber',2))
$$;
alter table "RecruitmentListingImmutableBlock" add checksum text;
create table "Recruitment360"(id uuid primary key,"recruiterJobId" text);
create table "RecruiterJob"(id text primary key,title text,"companyName" text,description text,location text,contract text,"remoteMode" text,"minExperienceYears" int,sector text,tags text[],"recruiterUserId" text);
create table "Application"(id text primary key,"userId" text,status text,"recruitment360Status" text,"officialListingConsent" boolean,"officialListingDisplayName" text,"recruiterJobId" text);
create table "RecruitmentApplicationState"("applicationId" text,"currentState" text,"stepNumber" int);
create table "RecruitmentShortlist"("applicationId" text,status text,"recruitmentId" uuid);
create table "RecruitmentTestSession"("applicationId" text,id text,status text);
create table "RecruitmentInterview"("applicationId" text,id text,status text);
create table "RecruitmentDecision"("applicationId" text,id text,outcome text);
create table "RecruitmentListingErratum"("versionId" uuid,"erratumNumber" int,summary text,details text);
create table "Profile"("userId" text primary key,"firstName" text,"lastName" text,headline text,summary text,location text,"targetRoles" text[],"preferredSectors" text[],"targetCities" text[],"contractPreferences" text[],"remotePreference" text,"publicDiscoverable" boolean,secret text default 'PRIVATE_FIELD');
create table "User"(id text primary key,"displayName" text,"firstName" text,"lastName" text,"profilePhotoUrl" text,"englishLevel" text,licences text[],email text default 'PRIVATE_FIELD');
create table "Experience"("userId" text,"startDate" date);
create table "Skill"("userId" text,name text);
create table "Education"("userId" text,"startDate" date);
create table "CVShare"(id text primary key,token text unique,"userId" text,"jobId" text,source text,"viewCount" int,"jobTitleSnapshot" text,"companyNameSnapshot" text,"revokedAt" timestamptz,"expiresAt" timestamptz);
create table "JoblyAnalyticsReport"(id text primary key,title text,"reportType" text,"fileFormat" text,payload jsonb,"createdAt" timestamptz default now(),"shareExpiresAt" timestamptz,"shareTokenHash" text,secret text default 'PRIVATE_FIELD');
create table "MobilityPass"("mobilityRequestId" uuid,"passCode" text,"passUsages" int,secret text default 'PRIVATE_FIELD');
create table "MobilityRequest"(id uuid,"companyAgreementId" int,"recruiterGuaranteeId" int,status text,"currentStep" int,"eligibilityStatus" text,"eligibilityThresholdPercent" int,"salaryApproved" int,"costTotal" int,"salaryCurrency" text,"recruiterGuaranteed" boolean,"recruiterUserId" text);
create table "MobilityCompanyAgreement"(id int,accepted boolean,"repaymentGuaranteed" boolean,"acceptedAt" timestamptz,"recruiterUserId" text);
create table "MobilityRecruiterGuarantee"(id int,accepted boolean,status text,"acceptedAt" timestamptz,"mobilityRequestId" uuid,"recruiterUserId" text,currency text,"guaranteedAmount" int);
create table "MobilityProgram"(id int,currency text,"commitmentVerifiedAt" timestamptz,"commitmentReference" text,"commitmentEvidenceUrl" text,code text,name text);
create table "MobilityFundingAllocation"(id int,"programId" int,"mobilityRequestId" uuid,status text,currency text,"approvedAmount" int);
create table "MobilityFundingTransaction"("allocationId" int,"transactionType" text,status text,currency text,amount int,"executedAt" timestamptz,"verifiedAt" timestamptz,"verifiedByUserId" text,"externalReference" text,"evidenceUrl" text);
