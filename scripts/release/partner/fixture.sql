-- CI only. Inherit J091's tables and keep all commission, KYC and agreement data read-only.
alter table public."Partner"
  add "partnerType" text not null, add "payoutProvider" text, add "payoutPhone" text;
alter table public."PartnerKyc"
  add id uuid default gen_random_uuid(), add "locationText" text,
  add "locationLat" numeric, add "locationLng" numeric, add "locationConsent" boolean,
  add "consentProgramme" boolean, add "consentPrivacy" boolean, add "consentSecurity" boolean,
  add "consentAntiFraud" boolean, add "termsVersion" text, add "acceptedAt" timestamptz,
  add "createdAt" timestamptz, add "updatedAt" timestamptz,
  add "idFrontPath" text, add "idBackPath" text;
create table public."PartnerAgreement" (
  id uuid primary key, "partnerId" uuid references public."Partner"(id), version text,
  "agreementType" text, "partnerName" text, "partnerUsername" text,
  "adminSignerName" text, "adminSignerRole" text, "documentContent" text,
  "acceptedAt" timestamptz, status text, "createdAt" timestamptz
);
create table public."AdminManagedAccount" (
  "userId" uuid references public."User"(id), "accountType" text,
  "organizationType" text, "organizationName" text, website text, city text, country text, status text
);
grant select on public."PartnerAgreement", public."AdminManagedAccount" to ci_api;
revoke insert on public."Partner" from ci_api;
grant update ("payoutProvider","payoutPhone") on public."Partner" to ci_api;

-- Two users bound to real isolated GoTrue identities by the runner before any route is called.
insert into public."User"(id,"authUserId",username,email,role) values
  ('10000000-0000-4000-8000-000000000001',gen_random_uuid(),'JB-ONE','one@example.com','PARTNER'),
  ('10000000-0000-4000-8000-000000000002',gen_random_uuid(),'JB-TWO','two@example.com','PARTNER');
insert into public."Partner"(id,"userId","referralCode","partnerType","kycStatus","payoutProvider","payoutPhone")
values
  ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','ONE_CI','BRAND_AMBASSADOR','PENDING','ORANGE_MONEY','000000001'),
  ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002','TWO_CI','DISTRIBUTOR','VERIFIED','MTN_MOMO','000000002');
insert into public."PartnerKyc" ("partnerId",status,"termsVersion","locationText","idFrontPath","idBackPath") values
  ('20000000-0000-4000-8000-000000000001','SUBMITTED','BA-2026.09','FIXTURE-A','private-front','private-back');
insert into public."AdminManagedAccount" ("userId","accountType","organizationType","organizationName",status)
values ('10000000-0000-4000-8000-000000000002','PARTNER','TEST','FIXTURE-B','ACTIVE');

-- Seven records share each timestamp, including across page and query batch boundaries.
insert into public."Commission"(id,"partnerId",event,"createdAt",status,amount,currency)
select ('30000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'20000000-0000-4000-8000-000000000001',
  'FIXTURE_A', timestamptz '2026-01-01 00:00:00+00'+((n-1)/7)*interval '1 second',
  (array['PAID','PAYABLE','PAYMENT_EXECUTED','PENDING'])[1+n%4],n,'XAF'
from generate_series(1,517) as s(n);
insert into public."Commission"(id,"partnerId",event,"createdAt",status,amount,currency) values
  ('40000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002','FIXTURE_B','2026-01-02','PAYABLE',123456,'XAF'),
  ('40000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','FIXTURE_B','2026-01-03','PENDING',42,'XAF');
