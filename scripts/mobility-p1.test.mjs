import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { acceptedMobilityOffer } from "../lib/mobilityOffer.ts";
import { calculateMobilityEligibility, DEFAULT_MOBILITY_THRESHOLD_PERCENT } from "../lib/mobilityEligibility.ts";

const establishedUser = new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString();
const complete = {
  approvedSalary: 300000,
  salaryCurrency: "XAF",
  costs: [{ category: "TRANSPORT", amount: 90000, currency: "XAF", source: "SYSTEM_ESTIMATE" }],
  companyMobilityAgreementAccepted: true,
  recruiterGuaranteeAccepted: true,
  userCreatedAt: establishedUser,
};

test("le seuil métier canonique est 50 %", () => {
  assert.equal(DEFAULT_MOBILITY_THRESHOLD_PERCENT, 50);
});

test("le dossier est éligible sous le seuil avec toutes les conditions requises", () => {
  const decision = calculateMobilityEligibility(complete);
  assert.equal(decision.status, "ELIGIBLE");
  assert.equal(decision.burdenPercent, 30);
  assert.equal(decision.maximumEligibleCost, 150000);
  assert.equal(decision.repaymentMonths, 3);
});

test("la frontière exacte à 50 % est incluse", () => {
  const decision = calculateMobilityEligibility({
    ...complete,
    costs: [{ category: "TRANSPORT", amount: 150000, currency: "XAF" }],
  });
  assert.equal(decision.status, "ELIGIBLE");
  assert.equal(decision.burdenPercent, 50);
});

test("un coût supérieur à 50 % est inéligible", () => {
  const decision = calculateMobilityEligibility({
    ...complete,
    costs: [{ category: "TRANSPORT", amount: 150001, currency: "XAF" }],
  });
  assert.equal(decision.status, "INELIGIBLE");
  assert.ok((decision.burdenPercent ?? 0) > 50);
});

test("une convention employeur manquante bloque la décision", () => {
  const decision = calculateMobilityEligibility({ ...complete, companyMobilityAgreementAccepted: false });
  assert.equal(decision.status, "NEEDS_INFO");
  assert.ok(decision.missingInformation.includes("COMPANY_MOBILITY_AGREEMENT"));
});

test("une garantie recruteur manquante bloque la décision", () => {
  const decision = calculateMobilityEligibility({ ...complete, recruiterGuaranteeAccepted: false });
  assert.equal(decision.status, "NEEDS_INFO");
  assert.ok(decision.missingInformation.includes("RECRUITER_GUARANTEE"));
});

test("un utilisateur de moins de trois mois est inéligible", () => {
  const decision = calculateMobilityEligibility({
    ...complete,
    userCreatedAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
  });
  assert.equal(decision.status, "INELIGIBLE");
  assert.ok(decision.missingInformation.includes("USER_TENURE_3_MONTHS"));
});

test("une devise incohérente n'est jamais comparée au salaire", () => {
  const decision = calculateMobilityEligibility({
    ...complete,
    costs: [{ category: "TRANSPORT", amount: 90000, currency: "EUR" }],
  });
  assert.equal(decision.status, "NEEDS_INFO");
  assert.equal(decision.burdenPercent, null);
  assert.ok(decision.missingInformation.includes("MOBILITY_COST_CURRENCY_MISMATCH"));
});

test("un montant de coût invalide ne disparaît pas silencieusement", () => {
  const decision = calculateMobilityEligibility({
    ...complete,
    costs: [{ category: "TRANSPORT", amount: -1, currency: "XAF" }],
  });
  assert.equal(decision.status, "NEEDS_INFO");
  assert.ok(decision.missingInformation.includes("INVALID_MOBILITY_COSTS"));
});

test("le Talent ne peut pas fournir le salaire de référence", () => {
  const route = readFileSync(new URL("../app/api/mobility/request/route.ts", import.meta.url), "utf8");
  const offer=readFileSync(new URL("../lib/mobilityOffer.ts", import.meta.url),"utf8");
  assert.match(route,/readAcceptedMobilityOffer\(gate.sb, application.id\)/);
  assert.match(offer,/from\("RecruitmentOffer"\)/);
  assert.match(offer,/\.eq\("applicationId",applicationId\)/);
  assert.match(offer,/Number\(offer.salaryProposed\)>0/);
  assert.match(route, /salaryProposed/);
  assert.match(route, /salarySource: "RECRUITER_OFFER"/);
  assert.doesNotMatch(route, /body\.salary|body\["salary"\]/);
});

test("le gate Mobility réutilise les droits canoniques Talent et le contrôle de session", async () => {
  const source = readFileSync(new URL("../lib/mobilityB4Server.ts", import.meta.url), "utf8");
  const ts = (await import("typescript")).default;
  const { runInNewContext } = await import("node:vm");
  const code = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const module={exports:{}};
  let auth=null,plan="FREE",lookups=0;
  const db={};
  const shared={getAuthUser:async()=>auth,adminClient:()=>db,ensureUser:async(sb,u)=>{assert.equal(sb,db);assert.equal(u,auth);return {id:"internal-owner"};}};
  runInNewContext(code,{module,exports:module.exports,require(name){
    if(name==="./server-auth")return shared;
    if(name==="./mobilityServer")return {requireRole:()=>null};
    if(name==="./entitlements")return {getActivePlanCode:async(sb,id,product)=>{lookups++;assert.equal(sb,db);assert.equal(id,"internal-owner");assert.equal(product,"TALENT");return plan;}};
    throw Error("Unexpected import "+name);
  }});
  assert.equal(module.exports.authUser,shared.getAuthUser);
  assert.equal(module.exports.adminClient,shared.adminClient);
  assert.equal(module.exports.ensureUser,shared.ensureUser);
  const req=new Request("https://jobly.test/api/mobility/request");
  assert.equal((await module.exports.requirePremium(req)).status,401);
  assert.equal(lookups,0);
  auth={id:"verified-auth"};
  for(const denied of ["FREE","UNKNOWN"]){plan=denied;assert.equal((await module.exports.requirePremium(req)).status,403);}
  for(const allowed of ["START","PREMIUM","PRO"]){plan=allowed;const result=await module.exports.requirePremium(req);assert.equal(result.user.id,"internal-owner");assert.equal(result.sb,db);}
  assert.equal(lookups,5);
  const canonical=readFileSync(new URL("../lib/entitlements.ts",import.meta.url),"utf8");
  assert.match(canonical,/isEligibleSubscription/);
  assert.match(canonical,/\.eq\("productType", productType\)/);
});

test("les rapports Mobility ne sortent que les dossiers reliés à l'acteur", () => {
  const route = readFileSync(new URL("../app/api/mobility/partner/reports/route.ts", import.meta.url), "utf8");
  assert.match(route, /getRecruiterMobilityRequestIds/);
  assert.match(route, /getUserMobilityInstitutionIds/);
  assert.match(route, /query\.in\("id", ids\)/);
});

test("le prestataire Mobility dispose de son propre registre et d'une preuve KYC privée", () => {
  const route = readFileSync(new URL("../app/api/mobility/partner/me/route.ts", import.meta.url), "utf8");
  assert.match(route, /MobilityServiceProvider/);
  assert.match(route, /kycEvidenceStoragePath/);
  assert.doesNotMatch(route, /MOBILITY_PROVIDER_SCHEMA_NOT_INSTALLED/);
});

test("la validation institutionnelle exige accès, éligibilité et garantie", () => {
  const route = readFileSync(new URL("../app/api/mobility/partner/validate/route.ts", import.meta.url), "utf8");
  assert.match(route, /getUserMobilityInstitutionIds/);
  assert.match(route, /institutionOwnsMobilityRequest/);
  assert.match(route, /request\.eligibilityStatus !== "ELIGIBLE"/);
  assert.match(route, /request\.recruiterGuaranteed !== true/);
});


test("les tables prestataires et les pièces KYC utilisent un coffre privé", () => {
  const sql = readFileSync(new URL("../supabase/migrations/20261105171849_mobility_provider_funding_runtime.sql", import.meta.url), "utf8");
  assert.ok(sql.includes('create table if not exists public."MobilityServiceProvider"'));
  assert.ok(sql.includes('create table if not exists public."MobilityProviderService"'));
  assert.ok(sql.includes('create table if not exists public."MobilityProviderAssignment"'));
  assert.ok(sql.includes('create table if not exists public."MobilityProgramApplication"'));
  assert.ok(sql.includes("'mobility-provider-documents'"));
  assert.ok(sql.includes("public = false"));
  assert.ok(sql.includes('alter table public."MobilityServiceProvider" enable row level security'));
  assert.ok(sql.includes('revoke all on public."MobilityServiceProvider" from anon, authenticated'));
  assert.ok(sql.includes('grant all on public."MobilityServiceProvider" to service_role'));
});

test("les allocations imposent une candidature approuvée, une preuve budgétaire et le rejet des DEMO", () => {
  const sql = readFileSync(new URL("../supabase/migrations/20261105171849_mobility_provider_funding_runtime.sql", import.meta.url), "utf8");
  assert.ok(sql.includes("MOBILITY_PROGRAM_APPLICATION_NOT_APPROVED"));
  assert.ok(sql.includes("MOBILITY_PROGRAM_BUDGET_EXCEEDED"));
  assert.ok(sql.includes("MOBILITY_PROGRAM_NOT_FUNDING_READY"));
  assert.ok(sql.includes("like '%DEMO%'"));
  assert.ok(sql.includes("for update"));
  assert.ok(sql.includes("revoke all on function public.mobility_approve_funding_allocation"));
  assert.ok(sql.includes("grant execute on function public.mobility_approve_funding_allocation"));
});

test("le décaissement exige une preuve externe et reste en attente avant vérification", () => {
  const sql = readFileSync(new URL("../supabase/migrations/20261105171849_mobility_provider_funding_runtime.sql", import.meta.url), "utf8");
  const route = readFileSync(new URL("../app/api/institution/mobility/funding/disburse/route.ts", import.meta.url), "utf8");
  assert.ok(sql.includes("PENDING_VERIFICATION"));
  assert.ok(sql.includes("mobility_verify_funding_disbursement"));
  assert.match(route, /externalReference/);
  assert.match(route, /evidenceUrl/);
  assert.match(route, /idempotencyKey/);
  assert.match(route, /Aucun paiement n'est réputé exécuté/);
});

test("la validation des prestataires est limitée à l'administration et au KYC stocké dans le coffre privé", () => {
  const upload = readFileSync(new URL("../app/api/mobility/partner/kyc-document/route.ts", import.meta.url), "utf8");
  const verify = readFileSync(new URL("../app/api/mobility/admin/providers/verify/route.ts", import.meta.url), "utf8");
  assert.match(upload, /mobility-provider-documents/);
  assert.match(upload, /upsert: false/);
  assert.match(verify, /"ADMIN"/);
  assert.match(verify, /decision === "VERIFY" \? "VERIFIED"/);
  assert.match(verify, /decision === "VERIFY" \? "ACTIVE"/);
  assert.match(verify, /createSignedUrl|storage\.from/);
});

test("une affectation prestataire requiert éligibilité, garantie, allocation et KYC vérifié", () => {
  const route = readFileSync(new URL("../app/api/institution/mobility/providers/assign/route.ts", import.meta.url), "utf8");
  assert.match(route, /kycStatus !== "VERIFIED"/);
  assert.match(route, /status !== "ACTIVE"/);
  assert.match(route, /eligibilityStatus !== "ELIGIBLE"/);
  assert.match(route, /recruiterGuaranteed !== true/);
  assert.match(route, /APPROVED/);
});

test("le parcours institutionnel de programme est restreint aux administrateurs actifs", () => {
  const dashboard = readFileSync(new URL("../app/api/institution/mobility/dashboard/route.ts", import.meta.url), "utf8");
  const review = readFileSync(new URL("../app/api/institution/mobility/applications/route.ts", import.meta.url), "utf8");
  assert.match(dashboard, /getUserMobilityInstitutionIds/);
  assert.match(review, /getUserMobilityInstitutionIds/);
  assert.match(review, /PROGRAM_APPLICATION_/);
});

test("le contrat employeur est versionné et exige un représentant habilité", () => {
  const route = readFileSync(new URL("../app/api/mobility/recruiter/agreement/route.ts", import.meta.url), "utf8");
  assert.match(route, /JOBLY-MOBILITY-EMPLOYER-2026-11-05-v1/);
  assert.match(route, /authorizedRepresentative !== true/);
  assert.match(route, /eq\("recruiterUserId", user\.id\)/);
  assert.match(route, /acceptanceUserAgent/);
});

test("le schéma Prisma expose les modèles et colonnes Mobility P1", () => {
  const schema = readFileSync(new URL("../packages/database/prisma/schema.prisma", import.meta.url), "utf8");
  for (const model of [
    "MobilityServiceProvider", "MobilityProviderService", "MobilityProviderAssignment",
    "MobilityProgram", "MobilityProgramApplication", "MobilityFundingAllocation",
    "MobilityFundingTransaction", "MobilityEligibilityDecision", "MobilityCompanyAgreement",
  ]) assert.match(schema, new RegExp("model " + model + " \\{"));
  assert.match(schema, /eligibilityThresholdPercent Decimal/);
});

test("la règle de seuil ne valide jamais un coût supérieur à 50 % masqué par un arrondi", () => {
  const engine = readFileSync(new URL("../lib/mobilityEligibility.ts", import.meta.url), "utf8");
  assert.match(engine, /roundPercent/);
  const decision = calculateMobilityEligibility({
    ...complete,
    costs: [{ category: "TRANSPORT", amount: 150001, currency: "XAF" }],
  });
  assert.equal(decision.status, "INELIGIBLE");
  assert.ok((decision.burdenPercent ?? 0) > 50);
});

test("la migration aligne MobilityRequest.recruiterGuaranteed avec le modèle Prisma", () => {
  const sql = readFileSync(new URL("../supabase/migrations/20261105171849_mobility_provider_funding_runtime.sql", import.meta.url), "utf8");
  const schema = readFileSync(new URL("../packages/database/prisma/schema.prisma", import.meta.url), "utf8");
  assert.match(sql, /alter table public\."MobilityRequest"[\s\S]*add column if not exists "recruiterGuaranteed" boolean not null default false/);
  assert.match(schema, /recruiterGuaranteed Boolean\s+@default\(false\)/);
});

test("toutes les routes Mobility historiques utilisent le raccordement B4 et non le helper obsolète", async()=>{
 const {readdirSync}=await import("node:fs");
 const {join}=await import("node:path");
 const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]);
 const roots=["app/api/mobility","app/api/institution/mobility"];
 const required=[
  "app/api/institution/mobility/applications/route.ts",
  "app/api/institution/mobility/dashboard/route.ts",
  "app/api/institution/mobility/funding/allocate/route.ts",
  "app/api/institution/mobility/funding/disburse/route.ts",
  "app/api/institution/mobility/programs/route.ts",
  "app/api/institution/mobility/providers/assign/route.ts",
  "app/api/institution/mobility/providers/route.ts",
  "app/api/mobility/admin/funding/pending/route.ts",
  "app/api/mobility/admin/funding/verify/route.ts",
  "app/api/mobility/admin/generate-pass/route.ts",
  "app/api/mobility/admin/programs/route.ts",
  "app/api/mobility/admin/programs/verify/route.ts",
  "app/api/mobility/admin/providers/document/route.ts",
  "app/api/mobility/admin/providers/route.ts",
  "app/api/mobility/admin/providers/verify/route.ts",
  "app/api/mobility/estimate/route.ts",
  "app/api/mobility/jia/intelligence/route.ts",
  "app/api/mobility/partner/assignments/route.ts",
  "app/api/mobility/partner/evidence/route.ts",
  "app/api/mobility/partner/housing/route.ts",
  "app/api/mobility/partner/kyc-document/route.ts",
  "app/api/mobility/partner/me/route.ts",
  "app/api/mobility/partner/reports/route.ts",
  "app/api/mobility/partner/services/route.ts",
  "app/api/mobility/partner/validate/route.ts",
  "app/api/mobility/pass/route.ts",
  "app/api/mobility/program-applications/route.ts",
  "app/api/mobility/programs/route.ts",
  "app/api/mobility/recruiter/agreement/route.ts",
  "app/api/mobility/recruiter/guarantee/route.ts",
  "app/api/mobility/request/route.ts"
];
 const exceptions=new Set(["app/api/mobility/estimate/route.ts","app/api/mobility/jia/intelligence/route.ts","app/api/mobility/partner/housing/route.ts"]);
 const actual=roots.flatMap(root=>walk(root).filter(p=>p.endsWith("route.ts"))).map(p=>p.replaceAll("\\","/")).sort();
 assert.deepEqual(actual,required);
 let routed=0;
 for(const file of actual){
  const code=readFileSync(file,"utf8");
  assert.doesNotMatch(code,/\/lib\/mobilityServer["']/);
  if(!exceptions.has(file)){assert.ok(code.includes("/lib/mobilityB4Server"),file+" : raccordement canonique obligatoire");routed++;}
 }
 assert.equal(routed,28);
});


test("B6: public Pass resets state by route code and rejects stale or mismatched replies",()=>{
 const source=readFileSync(new URL("../app/pass/[code]/page.tsx",import.meta.url),"utf8");
 for(const term of ["key={code}","new AbortController()","body.pass?.passCode !== code","body.pass?.status !== \"VALID\"","Number.isInteger(body.pass?.passUsages)","controller.abort()","no-referrer"])assert.ok(source.includes(term),term);
});
test("B6: transport validations reuse canonical assignments, never institutional subsidy authority",()=>{
 const page=readFileSync(new URL("../app/bons-plans/mobility/partner/validations/page.tsx",import.meta.url),"utf8");
 const shared=readFileSync(new URL("../components/mobility/PartnerAssignments.tsx",import.meta.url),"utf8");
 assert.match(page,/PartnerAssignments.*validationOnly/);
 assert.doesNotMatch(page,/PartnerUnavailable/);
 for(const term of ['row.status === "IN_PROGRESS"','service?.serviceType === "TRANSPORT"','validationOnly ? []','window.confirm','/api/mobility/partner/assignments','setRows([]); setCodes({});'])assert.ok(shared.includes(term),term);
 assert.doesNotMatch(shared,/\/api\/mobility\/partner\/validate/);
 const api=readFileSync(new URL("../app/api/mobility/partner/assignments/route.ts",import.meta.url),"utf8");
 assert.match(api,/mobility_consume_pass/);
 assert.match(api,/p_actor_user_id/);
});


test("B6: shared accepted-offer gate rejects interviews and unapproved salaries",()=>{
 const pending={status:"INTERVIEW",salaryProposed:500000};const accepted={status:"ACCEPTED",salaryProposed:500000};
 assert.equal(acceptedMobilityOffer([pending]),null);
 assert.equal(acceptedMobilityOffer([{status:"ACCEPTED",salaryProposed:0}]),null);
 assert.equal(acceptedMobilityOffer([{status:"ACCEPTED",salaryProposed:"NaN"}]),null);
 assert.equal(acceptedMobilityOffer([pending,accepted]),accepted);
 const preflight=readFileSync(new URL("../app/api/matches/last-accepted/route.ts",import.meta.url),"utf8");
 const submission=readFileSync(new URL("../app/api/mobility/request/route.ts",import.meta.url),"utf8");
 assert.match(preflight,/readAcceptedMobilityOffer\(sb,application.id\)/);
 assert.match(preflight,/\.eq\("userId",u.id\)/);
 assert.match(submission,/readAcceptedMobilityOffer\(gate.sb, application.id\)/);
 assert.doesNotMatch(preflight,/\.in\("status",\["OFFER","INTERVIEW"\]\)/);
});

test("B6 native provider dispatch preserves verified roles, exact assignment and transport-only validation",async()=>{
 const src=readFileSync(new URL("../components/native-b6-provider.ts",import.meta.url),"utf8");
 const ts=(await import("typescript")).default;
 const {runInNewContext}=await import("node:vm");
 const code=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const module={exports:{}};const id="00000000-0000-0000-0000-000000000001";
 let role="FINANCE",kyc="VERIFIED",calls=[];
 const fetch=async(url,opts)=>{calls.push({url,opts});return {ok:true,json:async()=>url.endsWith("/me")?{provider:{providerType:role,status:"ACTIVE",kycStatus:kyc}}:{assignments:[{id,status:"IN_PROGRESS",MobilityProviderService:{serviceType:role==="FINANCE"?"FINANCING":role}}]}}};
 runInNewContext(code,{module,exports:module.exports,fetch});
 const api=module.exports,prefix="/bons-plans/mobility/partner/";
 const finance=await api.fetchProviderCatalog(prefix+"dossiers",{});
 assert.equal(finance.rows[0].category,"FINANCE:IN_PROGRESS");
 const consume=JSON.stringify({id,kind:"consume",passCode:"JOBLY-MOB-"+"a".repeat(32)});
 const transition=JSON.stringify({id,kind:"transition",status:"COMPLETED"});
 assert.equal(api.providerAction(prefix+"dossiers",consume,finance),null);
 assert.equal(api.providerAction(prefix+"dossiers",transition,finance).method,"PATCH");
 await assert.rejects(()=>api.fetchProviderCatalog(prefix+"validations",{}));
 role="TRANSPORT";const transport=await api.fetchProviderCatalog(prefix+"validations",{});
 assert.equal(api.providerAction(prefix+"validations",consume,transport).method,"POST");
 assert.equal(api.providerAction(prefix+"validations",transition,transport),null);
 assert.equal(api.providerAction(prefix+"validations",JSON.stringify({id:"foreign",kind:"consume",passCode:"JOBLY-MOB-"+"a".repeat(32)}),transport),null);
 kyc="PENDING";await assert.rejects(()=>api.fetchProviderCatalog(prefix+"validations",{}));
 assert.ok(calls.every(x=>x.url==="/api/mobility/partner/me"||x.url==="/api/mobility/partner/assignments"));
});

test("B6 provider workspace reports exclude other-role dossiers and service draft cannot select provider authority",async()=>{
 const src=readFileSync(new URL("../components/native-b6-provider.ts",import.meta.url),"utf8");
 const ts=(await import("typescript")).default;const {runInNewContext}=await import("node:vm");
 const module={exports:{}};const id="00000000-0000-0000-0000-000000000001",foreign="00000000-0000-0000-0000-000000000002";
 const fetch=async(url)=>({ok:true,json:async()=>url.endsWith("/me")?{provider:{providerType:"HOUSING",status:"ACTIVE",kycStatus:"VERIFIED",displayName:"Provider"}}:url.endsWith("/assignments")?{assignments:[{mobilityRequestId:id,status:"IN_PROGRESS",MobilityProviderService:{serviceType:"HOUSING"}}]}:url.includes("/reports")?{rows:[{id,departCity:"A",arriveeCity:"B"},{id:foreign,departCity:"C",arriveeCity:"D"}]}:{services:[]}});
 runInNewContext(ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports,fetch});
 const api=module.exports,prefix="/bons-plans/mobility/partner/";
 const result=await api.fetchProviderCatalog(prefix+"rapports",{});
 assert.equal(result.rows.length,1);assert.equal(result.rows[0].id,id);
 const dash=await api.fetchProviderCatalog(prefix+"dashboard",{});
 assert.ok(dash.rows.some(x=>x.href===prefix+"logements"));assert.ok(!dash.rows.some(x=>x.href===prefix+"financements"));
 const draft={title:"Room",city:"Douala",description:"",priceAmount:null};
 assert.equal(api.providerServiceDraft(prefix+"logements",JSON.stringify(draft)).currency,"XAF");
 assert.equal(api.providerServiceDraft(prefix+"rapports",JSON.stringify(draft)),null);
 assert.equal(api.providerServiceDraft(prefix+"logements",JSON.stringify({...draft,providerType:"FINANCE"})),null);
 assert.equal(api.providerServiceDraft(prefix+"logements",JSON.stringify({...draft,priceAmount:-1})),null);
});

test("B6 Partner and Institution native projection journeys execute with controlled server fixtures",async()=>{
 const ts=(await import("typescript")).default;
 const {runInNewContext}=await import("node:vm");
 const {readFileSync}=await import("node:fs");
 const source=readFileSync("components/native-b6-workspaces.ts","utf8");
 const module={exports:{}};
 let calls=[],response={ok:true,json:async()=>({})};
 const fetch=async(url,options)=>{calls.push({url,options});return response;};
 runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports,fetch,URL});
 const {fetchWorkspaceCatalog}=module.exports;
 const opts={cache:"no-store",headers:{Authorization:"Bearer fixture-only"}};
 const reply=data=>{response={ok:true,json:async()=>data};calls=[];};
 reply({route:"/partner/referral",code:"JBLY-ABC234",link:"https://jobly.cm/join?ref=JBLY-ABC234",referralKyc:"SUBMITTED",scanAvailable:false});
 const referral=await fetchWorkspaceCatalog("/partner/referral",opts,"en");
 assert.equal(referral.rows[0].detail,"https://jobly.cm/join?ref=JBLY-ABC234");assert.equal(referral.referralKyc,"SUBMITTED");
 assert.equal(calls[0].url,"/api/partner/native-referral");assert.equal(calls[0].options.cache,"no-store");assert.equal(calls[0].options.redirect,"error");
 reply({route:"/partner/referral",code:"JBLY-ABC234",link:"https://jobly.cm/join?ref=JBLY-ABC234",referralKyc:"VERIFIED",scanAvailable:true});await assert.rejects(fetchWorkspaceCatalog("/partner/referral",opts,"en"),/referral/);
 reply({route:"/partner/referral",code:"JBLY-ABC234",link:"https://jobly.cm/join?ref=wrong"});
 await assert.rejects(fetchWorkspaceCatalog("/partner/referral",opts,"fr"),/referral/);
 reply({route:"/partner/payment",kyc:"SUBMITTED",payout:"MTN_MOMO",totals:{payable:12500,paid:0,pending:500},payoutPhone:"PRIVATE_FIXTURE",payoutDetails:{provider:"MTN_MOMO",phone:"+237600000000"},page:1,hasPrevious:false,hasNext:true,history:[{id:"fixture-commission",event:"Fixture commission",createdAt:"2026-12-01T10:00:00Z",status:"PAYABLE",amount:12500,currency:"XAF"}]});
 const payment=await fetchWorkspaceCatalog("/partner/payment",opts,"fr");
 assert.equal(payment.rows.find(x=>x.id==="payable").detail,"12500 XAF");assert.equal(payment.rows.find(x=>x.id==="paid").detail,"0 XAF");
 assert.match(payment.rows.find(x=>x.id==="kyc").detail,/vérification humaine en attente/);assert.ok(!JSON.stringify(payment).includes("PRIVATE_FIXTURE"));assert.ok(!JSON.stringify(payment).includes("fixture-only"));assert.equal(payment.payoutDetails.phone,"+237600000000");assert.equal(payment.rows.find(x=>x.id==="commission-fixture-commission").detail,"2026-12-01 · PAYABLE · 12500 XAF");assert.equal(payment.commissionPage.hasNext,true);assert.equal(calls[0].url,"/api/partner/native-referral?view=%2Fpartner%2Fpayment&page=1");
 reply({route:"/partner/payment",kyc:"PENDING",payout:"MTN_MOMO",payoutDetails:{provider:"MTN_MOMO",phone:null},totals:{payable:0,paid:0,pending:0},page:2,hasPrevious:true,hasNext:false,history:[]});
 assert.equal((await fetchWorkspaceCatalog("/partner/payment",opts,"en",undefined,2)).commissionPage.page,2);
 await assert.rejects(fetchWorkspaceCatalog("/partner/payment",opts,"en",undefined,1),/history/);
 reply({route:"/partner/payment",kyc:"PENDING",totals:{payable:-1,paid:0,pending:0}});
 await assert.rejects(fetchWorkspaceCatalog("/partner/payment",opts,"fr"),/metric/);
 reply({route:"/partner/profile",kyc:"PENDING",payout:null,payoutDetails:{provider:null,phone:null},code:"JBLY-ABC234"});
 const profile=await fetchWorkspaceCatalog("/partner/profile",opts,"en");assert.ok(profile.rows.every(x=>x.href===null||x.href.startsWith("/partner")));assert.equal(profile.rows.filter(x=>x.category==="PAYOUT_EDIT"&&x.href===null).length,1);assert.equal(profile.rows.find(x=>x.id==="referral-code").detail,"JBLY-ABC234");
 reply({route:"/partner/profile",kyc:"PENDING",payout:null,payoutDetails:{provider:"OTHER",phone:null},code:null});await assert.rejects(fetchWorkspaceCatalog("/partner/profile",opts,"en"),/payout/);
 const inst={institution:{id:"inst-a",name:"Institution fixture"},institutions:[{id:"inst-a",name:"Institution fixture"},{id:"inst-b",name:"Second fixture"}],kpis:{beneficiaries:12,applications:7,journeys:5,programs:2,communications:1},performance:{currentApplications:3,previousApplications:0}};
 reply(inst);
 const overview=await fetchWorkspaceCatalog("/institution",opts,"en","inst-a");
 assert.equal(overview.rows.find(x=>x.id==="beneficiaries").detail,"12");assert.equal(overview.rows.find(x=>x.category==="INSTITUTION_SELECT").id,"institution-inst-b");assert.ok(overview.rows.some(x=>x.category==="SIGNOUT"));
 assert.equal(calls[0].url,"/api/institution/overview?institutionId=inst-a");
 assert.ok(overview.rows.every(x=>x.href===null||x.href.startsWith("/institution")));
 await assert.rejects(fetchWorkspaceCatalog("/institution",opts,"en","inst-b"),/scope/);
 response={ok:false,status:403,json:async()=>({})};
 await assert.rejects(fetchWorkspaceCatalog("/institution",opts,"fr"),/workspace/);
 reply(inst);
 const mobility=await fetchWorkspaceCatalog("/institution/mobility",opts,"fr");
 assert.equal(mobility.rows.find(x=>x.id==="programs").detail,"2");assert.ok(!JSON.stringify(mobility).includes("allocationId"));
});

test("B6 BA and event payment native forms validate drafts and scope with executable fixtures",async()=>{
 const ts=(await import("typescript")).default,{runInNewContext}=await import("node:vm"),{readFileSync}=await import("node:fs");
 const module={exports:{}};let data={},ok=true;const fetch=async()=>({ok,json:async()=>data});
 runInNewContext(ts.transpileModule(readFileSync("components/native-b6-residual.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports,fetch});
 const {parseBaDraft,parsePaymentDraft,fetchResidualCatalog}=module.exports;
 assert.ok(parseBaDraft(JSON.stringify({programme:true,privacy:true,security:true,antiFraud:true})));assert.equal(parseBaDraft(JSON.stringify({programme:true,privacy:true,security:true,antiFraud:false})),null);
 assert.ok(parsePaymentDraft(JSON.stringify({method:"MTN_MOMO",reference:"TEST123",notes:""})));assert.equal(parsePaymentDraft(JSON.stringify({method:"OTHER",reference:"x",notes:""})),null);assert.equal(parsePaymentDraft(JSON.stringify({method:"OTHER",reference:"TEST",notes:"",approved:true})),null);
 data={route:"/partner/kyc",kyc:"SUBMITTED",termsVersion:"BA-2026.09",canSubmit:false};let k=await fetchResidualCatalog("/partner/kyc",{},"fr");assert.ok(k.rows.every(x=>x.category!=="BA_DRAFT"));
 await assert.rejects(fetchResidualCatalog("/partner/onboarding",{},"fr"),/scope/);
 data={route:"/partner/onboarding",kyc:"PENDING",termsVersion:"BA-2026.09",canSubmit:true};k=await fetchResidualCatalog("/partner/onboarding",{},"fr");assert.ok(k.rows.some(x=>x.category==="BA_DRAFT"));
 const route="/events/payment/pay-fixture";data={payment:{id:"pay-fixture",amount:1000,currency:"XAF",status:"PENDING"},event:{title:"Fixture"},purpose:"PUBLICATION",instructions:"Fixture",submission:null,canSubmit:true};let p=await fetchResidualCatalog(route,{},"en");assert.ok(p.rows.some(x=>x.category==="PAYMENT_DRAFT"));data.submission={status:"APPROVED",proofPath:"PRIVATE_FIXTURE"};p=await fetchResidualCatalog(route,{},"fr");assert.ok(p.rows.every(x=>x.category!=="PAYMENT_DRAFT"));assert.ok(!JSON.stringify(p).includes("PRIVATE_FIXTURE"));
 await assert.rejects(fetchResidualCatalog("/events/payment/other",{},"fr"),/payment/);ok=false;await assert.rejects(fetchResidualCatalog(route,{},"fr"),/residual/);
});

test("B6 native payout validates and confirms server result without exposing phone",async()=>{
 const ts=(await import("typescript")).default,{runInNewContext}=await import("node:vm"),{readFileSync}=await import("node:fs");const module={exports:{}};let calls=[],body={ok:true,payoutProvider:"MTN_MOMO"};const fetch=async(url,options)=>{calls.push({url,options});return {ok:true,json:async()=>body};};
 runInNewContext(ts.transpileModule(readFileSync("components/native-b6-workspaces.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports,fetch,URL});
 const {parsePayoutDraft,saveNativePayout}=module.exports;const d=parsePayoutDraft(JSON.stringify({provider:"MTN_MOMO",phone:"+237 612345678"}));assert.equal(d.phone,"+237612345678");assert.equal(parsePayoutDraft(JSON.stringify({provider:"OTHER",phone:"612345678"})),null);assert.equal(parsePayoutDraft(JSON.stringify({provider:"MTN_MOMO",phone:"abc"})),null);assert.equal(parsePayoutDraft(JSON.stringify({provider:"MTN_MOMO",phone:"612345678",userId:"other"})),null);
 assert.equal((await saveNativePayout(d,"fixture")).ok,true);assert.equal(calls[0].url,"/api/partner/profile");assert.equal(calls[0].options.headers["x-jobly-native-payout"],"1");body={ok:true,payoutProvider:"ORANGE_MONEY"};assert.equal((await saveNativePayout(d,"fixture")).uncertain,true);
});

 test("Native provider pages use exact bounded server pagination and reject inconsistent metadata",async()=>{const ts=(await import("typescript")).default;const {runInNewContext}=await import("node:vm");const module={exports:{}};let calls=[],bad=false;const fetch=async(url)=>{calls.push(url);return {ok:true,json:async()=>url.endsWith("/me")?{provider:{providerType:"TRANSPORT",status:"ACTIVE",kycStatus:"VERIFIED"}}:{assignments:[],pagination:{page:2,hasPrevious:!bad,hasNext:false}}}};runInNewContext(ts.transpileModule(readFileSync("components/native-b6-provider.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports,fetch});const p=await module.exports.fetchProviderCatalog("/bons-plans/mobility/partner/validations",{},2);assert.equal(p.providerPage.page,2);assert.ok(calls.includes("/api/mobility/partner/assignments?nativePage=2&validation=1"));bad=true;await assert.rejects(()=>module.exports.fetchProviderCatalog("/bons-plans/mobility/partner/validations",{},2));});


test("Android provider registration sends create-only request and verifies pending owner dossier",async()=>{
 const ts=(await import("typescript")).default,{runInNewContext}=await import("node:vm"),{File}=await import("node:buffer"),module={exports:{}};
 const calls=[],path="owner/00000000-0000-4000-8000-000000000001.pdf";
 let existing=false,created=false;
 const draft={providerType:"HOUSING",legalName:"Fixture",displayName:"Fixture",registrationNumber:"",countryCode:"CM",city:"Douala",contactEmail:"",contactPhone:"",acceptTerms:true,termsVersion:"JOBLY-MOBILITY-PROVIDER-2026-11-05-v1"};
 const provider={id:"provider-1",providerType:"HOUSING",kycEvidenceStoragePath:path,status:"PENDING_REVIEW",kycStatus:"PENDING",contractVersion:draft.termsVersion};
 const fetch=async(url,opts)=>{calls.push({url,opts});if(opts.method==="POST"&&url.endsWith("kyc-document"))return {status:201,json:async()=>({storagePath:path})};if(opts.method==="POST"){created=true;return {status:201,json:async()=>({provider})};}return {ok:true,json:async()=>({provider:existing||created?provider:null,termsVersion:draft.termsVersion})};};
 runInNewContext(ts.transpileModule(readFileSync("components/native-android-provider-registration.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports,fetch,File,FormData,Uint8Array,atob});
 const m=module.exports,signal=new AbortController().signal,proof={draft,file:new File(["%PDF-"],"fixture.pdf",{type:"application/pdf"})};
 assert.equal(await m.registerAndroidProvider(proof,"fixture",async()=>true,signal),"confirmed");
 const post=calls.find(x=>x.url.endsWith("/me")&&x.opts.method==="POST");
 assert.equal(post.opts.headers["x-jobly-native-provider-create"],"1");
 assert.equal(JSON.parse(post.opts.body).kycEvidenceStoragePath,path);
 calls.length=0;existing=true;assert.equal(await m.registerAndroidProvider(proof,"fixture",async()=>true,signal),"refused");assert.ok(calls.every(x=>x.opts.method!=="POST"));
 const server=readFileSync("app/api/mobility/partner/me/route.ts","utf8");assert.match(server,/nativeCreateOnly && existing/);assert.match(server,/existing && !nativeCreateOnly/);
});
