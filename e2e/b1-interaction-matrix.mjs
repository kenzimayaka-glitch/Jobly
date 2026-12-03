// B1 finite risk/contradiction matrix. Actual loopback Next.js + isolated Supabase.
// No real payment, messages, external crawl, production or existing account changes.
import assert from "node:assert/strict";
import {randomUUID,randomBytes,createHash} from "node:crypto";
import {mkdir,writeFile,readFile,rm} from "node:fs/promises";
import {spawnSync} from "node:child_process";
import {pathToFileURL} from "node:url";
import path from "node:path";
import {createClient} from "@supabase/supabase-js";
import {cleanupOwnedSubscriptions} from "./b1-cleanup-owned.mjs";
const ref="ofqqrryamslxoqkklraw", url="https://"+ref+".supabase.co", base="http://127.0.0.1:3217";
assert.equal(process.env.E2E_PROJECT_REF,ref);
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,url);
assert.equal(process.env.E2E_BASE_URL,base);
const key=process.env.SUPABASE_SECRET_KEY||"",pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||"";
if(key.startsWith("eyJ")){const c=JSON.parse(Buffer.from(key.split(".")[1],"base64url"));assert.equal(c.ref,ref);assert.equal(c.role,"service_role");}
else assert.ok(key.startsWith("sb_secret_"));
assert.ok(pub.startsWith("sb_publishable_"));
const admin=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}});
const run=randomUUID(), accounts=[], checks=[], jobs=[], storagePaths=[], promoFixtures=[];
let stage="preflight", cleanup=true, browser;
const cleanupIssues=[];
function cleanupFailure(stage,error){cleanup=false;const message=String(error?.message||"");cleanupIssues.push({stage,code:/^[A-Z0-9_]{1,100}$/.test(message)?message:"UNCLASSIFIED"});}
const opts={auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}};
const client=()=>createClient(url,pub,opts);
function record(id,lot,ok,http=null,reason=null){checks.push({id,lot,status:ok?"PASS":"FAIL",http,reason});}
function blocked(id,lot,reason){checks.push({id,lot,status:"BLOCKED",http:null,reason});}
async function probe(id,lot,fn){try{await fn();record(id,lot,true);}catch{record(id,lot,false,null,"Assertion or request failed");}}
async function request(route,actor=null,method="GET",body=undefined,headers={}){
  assert.ok(route.startsWith("/api/")&&!route.startsWith("//"));
  const h={"x-real-ip":"127.0.0.1",...headers};
  if(actor?.token){h.authorization="Bearer "+actor.token;h["x-jobly-device-id"]=actor.device;}
  if(body!==undefined)h["content-type"]="application/json";
  const r=await fetch(base+route,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(30000)});
  const data=await r.json().catch(()=>null);return {status:r.status,data,cache:r.headers.get("cache-control")||""};
}
async function check(id,lot,route,actor,method="GET",body=undefined,expected=200,verify=null,headers={}){
  try{const r=await request(route,actor,method,body,headers);let ok=r.status===expected;
    if(ok&&verify)ok=!!verify(r);
    record(id,lot,ok,r.status,ok?null:"Expected HTTP "+expected+" and specified invariant"+(typeof r.data?.code==="string"&&/^[A-Z0-9_]{1,80}$/.test(r.data.code)?" ("+r.data.code+")":""));
    return r;
  }catch{record(id,lot,false,null,"Request failed");return null;}
}
async function write(table,row){const r=await admin.from(table).insert(row);if(r.error)throw Error("FIXTURE_INSERT_"+table);}
async function provision(role){
  const email="jobly-e2e-matrix-"+role.toLowerCase()+"-"+run+"@jobly.test",password="JlyE2E!"+randomBytes(32).toString("base64url")+"aA9!";
  const username="b1_"+role.toLowerCase()+"_"+run.replaceAll("-","").slice(0,16);
  const auth=await admin.auth.admin.createUser({email,password,email_confirm:true,app_metadata:{e2e_fixture:true,e2e_role:role,e2e_ci_run:run}});
  if(auth.error||!auth.data.user?.id)throw Error("CREATE_AUTH_"+role);
  const a={id:randomUUID(),authId:auth.data.user.id,email,password,username,role,device:"b1-"+role+"-"+run,client:null,token:null,appCreated:false,profiles:[]};
  accounts.push(a);
  assert.equal(auth.data.user.app_metadata?.e2e_ci_run,run);
  await write("User",{id:a.id,authUserId:a.authId,email,username,role,country:"CM",displayName:"B1 matrix "+role,privacyAcceptedAt:new Date().toISOString()});
  a.appCreated=true;
  const profileId=randomUUID();
  await write("Profile",{id:profileId,userId:a.id,country:"CM",headline:"B1 synthetic "+role,publicDiscoverable:false});
  a.profiles.push(["Profile",profileId]);
  if(role==="RECRUITER"){const id=randomUUID();await write("RecruiterProfile",{id,userId:a.authId,companyName:"B1 synthetic company",verified:false});a.profiles.push(["RecruiterProfile",id]);}
  if(role==="PARTNER"){const id=randomUUID();await write("Partner",{id,userId:a.id,referralCode:"B1-"+run,partnerType:"BRAND_AMBASSADOR",locationConsent:false});a.profiles.push(["Partner",id]);}
  a.client=client();
  const s=await a.client.auth.signInWithPassword({email,password});
  if(s.error||!s.data.session?.access_token||s.data.user?.id!==a.authId)throw Error("AUTH_LOGIN_"+role);
  a.token=s.data.session.access_token;
  record(role+"-auth-real","01",true);
  return a;
}
try{
  const authCheck=await admin.auth.admin.listUsers({page:1,perPage:1});
  if(authCheck.error)throw Error("E2E_SERVER_KEY_INVALID");
  stage="provision";
  for(const role of ["TALENT","RECRUITER","PARTNER"])await provision(role);
  stage="anonymous-and-invalid";
  const anon=[null,{token:"invalid-e2e-token",device:"b1-invalid"}];
  const getProtected=["/api/profile","/api/jobs?scope=africa","/api/subscription","/api/payments","/api/payments/sms/config","/api/payments/sms/devices","/api/device-sessions","/api/account/backup"];
  for(let i=0;i<anon.length;i++){
    for(const route of getProtected)await check("deny-"+i+"-"+route,"01",route,anon[i],"GET",undefined,401);
    await check("deny-bootstrap-"+i,"15","/api/offline/bootstrap",anon[i],"GET",undefined,401,null,{"x-jobly-offline-bootstrap":"1"});
    await check("deny-sync-"+i,"15","/api/offline/sync",anon[i],"POST",{},401);
    await check("deny-subscription-"+i,"08","/api/subscription",anon[i],"POST",{},401);
    await check("deny-cron-jia-"+i,"18","/api/cron/jia-watch",anon[i],"GET",undefined,401);
    await check("deny-cron-analytics-"+i,"18","/api/cron/jobly-analytics",anon[i],"GET",undefined,401);
  }
  stage="cross-role";
  // Guarantee a visible synthetic offer independently of historic data freshness.
  // All actors are domiciled in CM. Africa excludes their home market.
  // Shared search marker with independently identified positive and negative controls.
  const now=new Date(), jobTitle="B1 synthetic "+run;
  const fixtures={};
  const specs=[
    ["local","CM",{}],
    ["africa","SN",{}],
    ["deadlineExpired","SN",{deadline:new Date(now.getTime()-86400000).toISOString()}],
    ["future","SN",{sourcePublishedAt:new Date(now.getTime()+86400000).toISOString()}],
    ["inactive","SN",{isActive:false}],
  ];
  for(const [name,countryCode,overrides] of specs){
    const id=randomUUID();
    const job={id,title:jobTitle+" "+name,description:"Synthetic isolated QA offer",countryCode,source:"B1-E2E-MATRIX",sourceUrl:"https://example.invalid/"+run+"/"+name,sourcePublishedAt:now.toISOString(),deadline:new Date(now.getTime()+86400000).toISOString(),isActive:true,applicationReady:false,opportunityType:"EMPLOI",...overrides};
    await write("Job",job);jobs.push({id,sourceUrl:job.sourceUrl});fixtures[name]=job;
  }
  await probe("market-fixture-contract","03",async()=>{
    const q=await admin.from("Job").select("id,countryCode,isActive,sourcePublishedAt,deadline,applicationReady").in("id",jobs.map(j=>j.id));
    assert.equal(q.error,null);assert.equal(q.data.length,specs.length);
    for(const [name,countryCode,overrides] of specs){
      const row=q.data.find(j=>j.id===fixtures[name].id);
      assert.ok(row);assert.equal(row.countryCode,countryCode);assert.equal(row.isActive,overrides.isActive??true);assert.equal(row.applicationReady,false);
      assert.equal(Date.parse(row.sourcePublishedAt),Date.parse(fixtures[name].sourcePublishedAt));
      assert.equal(Date.parse(row.deadline),Date.parse(fixtures[name].deadline));
    }
  });
  // Synthetic pending payments: no checkout, no provider invocation or transfer.
  for(const a of accounts){
    a.paymentId=randomUUID();
    await write("Payment",{id:a.paymentId,userId:a.id,provider:"SMS_MTN",externalId:a.paymentId,amount:5000,currency:"XAF",status:"PENDING",idempotencyKey:a.paymentId,payerPhone:"237600000001",smsMerchantAccount:"237600000002"});
  }
  for(const a of accounts){
    const prefix=a.role+"-";
    await check(prefix+"profile","01","/api/profile",a,"GET",undefined,200);
    await check(prefix+"device-list","01","/api/device-sessions",a,"GET",undefined,200,r=>r.data?.limit===3&&r.data.activeCount>=1&&r.data.activeCount<=3);
    for(const b of accounts){
      await check(prefix+"payment-owner-"+b.role,"08","/api/payments/"+b.paymentId,a,"GET",undefined,a===b?200:404,a===b?r=>r.data?.payment?.id===b.paymentId:null);
      if(a!==b)await check(prefix+"cross-offline-"+b.role,"15","/api/offline/sync",a,"POST",{userId:b.id,operations:[{id:randomUUID(),type:"profile.update",payload:{headline:"forbidden"}}]},403);
    }
    await check(prefix+"payment-history","08","/api/payments",a,"GET",undefined,200,r=>Array.isArray(r.data?.payments)&&r.data.payments.every(p=>p.userId===a.id));
    await check(prefix+"direct-payment-block","08","/api/payments",a,"POST",{},409,r=>r.data?.error==="SUBSCRIPTION_SMS_ONLY");
    for(const route of ["/api/payments/sms/config","/api/payments/sms/devices"]){
      await check(prefix+"admin-get-"+route,"09",route,a,"GET",undefined,403);
      await check(prefix+"admin-post-"+route,"09",route,a,"POST",{},403);
    }
    for(const product of ["TALENT","RECRUITER","INVALID"]){
      const status=product==="INVALID"?400:product==="RECRUITER"&&a.role!=="RECRUITER"?403:200;
      await check(prefix+"subscription-"+product,"08","/api/subscription?productType="+product,a,"GET",undefined,status,status===200?r=>r.data?.subscription?.plan==="FREE"&&r.data.subscription.productType===product:null);
    }
    // All paid plan/interval x forbidden provider combinations, never real provider.
    for(const plan of ["START","PREMIUM","PRO"])for(const interval of ["MONTHLY","ANNUAL"])for(const provider of ["ICLAN","MOCK","UNKNOWN",""]){
      await check(prefix+"no-external-"+plan+"-"+interval+"-"+(provider||"EMPTY"),"08","/api/subscription",a,"POST",{plan,interval,provider},400,r=>r.data?.error==="SUBSCRIPTION_SMS_ONLY");
    }
    await check(prefix+"bad-plan","08","/api/subscription",a,"POST",{plan:"FREE",interval:"MONTHLY",provider:"SMS_MTN"},400);
    await check(prefix+"bad-interval","08","/api/subscription",a,"POST",{plan:"START",interval:"DAY",provider:"SMS_MTN"},400);
    for(const provider of ["SMS_MTN","SMS_ORANGE"])await check(prefix+"invalid-phone-"+provider,"09","/api/subscription",a,"POST",{plan:"START",interval:"MONTHLY",provider,phone:"123"},400);
    await check(prefix+"offline-no-consent","15","/api/offline/bootstrap",a,"GET",undefined,400);
    await check(prefix+"offline-owner","15","/api/offline/bootstrap",a,"GET",undefined,200,r=>r.data?.userId===a.id&&r.data?.authUserId===a.authId&&r.data?.role===a.role&&r.cache.includes("no-store")&&Date.parse(r.data.expiresAt)>Date.parse(r.data.generatedAt),{"x-jobly-offline-bootstrap":"1"});
    await check(prefix+"offline-empty","15","/api/offline/sync",a,"POST",{userId:a.id,operations:[]},400);
    await check(prefix+"offline-limit","15","/api/offline/sync",a,"POST",{userId:a.id,operations:Array.from({length:101},()=>({id:randomUUID(),type:"profile.update"}))},400);
    const op={id:randomUUID(),type:"profile.update",payload:{headline:"B1 matrix updated "+a.role}};
    const deny={id:randomUUID(),type:"payment.execute",payload:{}};
    await check(prefix+"offline-apply","15","/api/offline/sync",a,"POST",{userId:a.id,operations:[op,deny]},200,r=>r.data?.applied?.includes(op.id)&&r.data?.failed?.some(f=>f.id===deny.id));
    await check(prefix+"offline-replay","15","/api/offline/sync",a,"POST",{userId:a.id,operations:[op]},200,r=>r.data?.applied?.includes(op.id)&&r.data?.pendingCount===0);
    await probe(prefix+"offline-receipt-invariant","15",async()=>{const q=await admin.from("OfflineSyncReceipt").select("status").eq("userId",a.id).eq("operationId",op.id);assert.equal(q.error,null);assert.equal(q.data.length,1);assert.equal(q.data[0].status,"APPLIED");});
    const backup=await check(prefix+"backup-read","15","/api/account/backup",a,"GET",undefined,200,r=>r.data?.format==="jobly-account-backup"&&r.cache.includes("no-store")&&r.data.checksum===createHash("sha256").update(JSON.stringify(r.data.data)).digest("hex"));
    if(backup?.status===200){await check(prefix+"backup-corruption","15","/api/account/backup",a,"POST",{...backup.data,checksum:"0".repeat(64)},422);
      await check(prefix+"backup-restore","15","/api/account/backup",a,"POST",backup.data,200);}
    else blocked(prefix+"backup-restore","15","Backup read failed");
    // Limit job-feed calls per account below documented 12/min quota.
    let seen=null;
    for(const scope of ["local","africa"])for(const page of [1,2])for(const limit of [1,10]){
      const p=await check(prefix+"jobs-"+scope+"-"+page+"-"+limit,"03","/api/jobs?scope="+scope+"&page="+page+"&limit="+limit,a,"GET",undefined,200,r=>Array.isArray(r.data?.jobs)&&r.data.count===r.data.jobs.length&&r.data.jobs.length<=limit&&r.data.jobs.every(j=>j.isVisible===true&&!j.deadlineExpired&&!j.platformExpired&&(scope==="local"?j.countryCode==="CM":j.countryCode!=="CM")));
      if(!seen&&p?.data?.jobs?.length)seen=p.data.jobs[0];
    }
    await check(prefix+"jobs-empty-search","03","/api/jobs?scope=africa&q=never-matches-"+run,a,"GET",undefined,200,r=>r.data?.count===0);
    // Exact result sets, not merely existence: refuse local, expired, future or inactive rows in Africa.
    // 12 total feed calls per actor, respecting existing anti-abuse quotas.
    for(const scope of ["local","africa"]){
      const expected=fixtures[scope];
      const result=await check(prefix+"jobs-synthetic-search-"+scope,"03","/api/jobs?scope="+scope+"&q="+run,a,"GET",undefined,200,r=>
        r.data?.market?.scope===scope&&r.data.market.userCountryCode==="CM"&&
        r.data.totalAvailable===1&&r.data.count===1&&r.data.jobs?.length===1&&
        r.data.jobs[0].id===expected.id&&r.data.jobs[0].countryCode===expected.countryCode&&
        r.data.jobs[0].isVisible===true&&r.data.jobs[0].applicationReady===false);
      // Diagnostic only: record synthetic fixture labels, never real offer identifiers or contents.
      if(result?.status===200){
        const found=(result.data?.jobs||[]).map(j=>Object.keys(fixtures).find(name=>fixtures[name].id===j.id)||"unexpected");
        console.log(JSON.stringify({marketProbe:prefix+scope,expected:scope,found,count:result.data?.count,homeCountry:result.data?.market?.userCountryCode}));
      }
    }
    await check(prefix+"jobs-multi-entitlement","03","/api/jobs?scope=countries&targetCountryCodes=CM,SN",a,"GET",undefined,403);
    if(seen)await check(prefix+"jobs-detail","03","/api/jobs/"+encodeURIComponent(seen.id)+"?source="+encodeURIComponent(seen.source),a,"GET",undefined,200,r=>r.data?.job?.id===seen.id&&r.data.job.publishedAt===seen.publishedAt);
    else blocked(prefix+"jobs-detail","03","Feed unavailable");
    for(const scope of ["local","africa"]){
      const expected=fixtures[scope];
      await check(prefix+"source-only-detail-"+scope,"03","/api/jobs/"+expected.id+"?source=discovery",a,"GET",undefined,200,r=>r.data?.job?.id===expected.id&&r.data.job.applicationReady===false&&r.data.job.offerStatus==="ACTIVE");
    }
    await check(prefix+"future-detail-denied","03","/api/jobs/"+fixtures.future.id+"?source=discovery",a,"GET",undefined,404);
    await check(prefix+"inactive-detail-denied","03","/api/jobs/"+fixtures.inactive.id+"?source=discovery",a,"GET",undefined,404);
    await check(prefix+"expired-detail-archive","03","/api/jobs/"+fixtures.deadlineExpired.id+"?source=discovery",a,"GET",undefined,200,r=>r.data?.job?.offerStatus==="EXPIRED"&&r.data.job.applicationReady===false);
    const own=await admin.from("Payment").select("id,status").eq("userId",a.id);
    record(prefix+"no-new-payment","08",!own.error&&own.data.length===1&&own.data[0].id===a.paymentId&&own.data[0].status==="PENDING");
  }
  stage="onboarding-and-cv";
  // Auth-only account: test the actual creation route instead of seeding User/Profile.
  const signEmail="jobly-e2e-matrix-onboard-"+run+"@jobly.test", signPassword="JlyE2E!"+randomBytes(32).toString("base64url")+"aA9!";
  const au=await admin.auth.admin.createUser({email:signEmail,password:signPassword,email_confirm:true,app_metadata:{e2e_fixture:true,e2e_role:"TALENT",e2e_ci_run:run}});
  if(au.error||!au.data.user?.id)throw Error("ONBOARD_AUTH_CREATE");
  const oa={id:null,authId:au.data.user.id,email:signEmail,password:signPassword,username:"b1_onboard_"+run.replaceAll("-","").slice(0,16),role:"TALENT",device:"b1-onboard-"+run,client:client(),token:null,appCreated:false,profiles:[]};
  accounts.push(oa);
  const sign=await oa.client.auth.signInWithPassword({email:signEmail,password:signPassword});
  if(sign.error||!sign.data.session?.access_token)throw Error("ONBOARD_AUTH_LOGIN");
  oa.token=sign.data.session.access_token;
  const onboarding={firstName:"B1",lastName:"Synthetic",email:signEmail,phone:"237600000009",country:"CM",username:oa.username,privacyAccepted:true};
  try{
    await check("onboarding-consent-required","01","/api/auth/complete-signup",oa,"POST",{...onboarding,privacyAccepted:false},400);
    await check("onboarding-email-mismatch","01","/api/auth/complete-signup",oa,"POST",{...onboarding,email:"other@example.invalid"},400);
    await check("onboarding-name-conflict","01","/api/auth/complete-signup",oa,"POST",{...onboarding,username:accounts[0].username},409);
    await probe("onboarding-denials-no-user","01",async()=>{const q=await admin.from("User").select("id").eq("authUserId",oa.authId);assert.equal(q.error,null);assert.equal(q.data.length,0);});
    await check("onboarding-real-create","01","/api/auth/complete-signup",oa,"POST",onboarding,200,r=>r.data?.ok===true&&!!r.data.userId);
    await check("onboarding-repeat","01","/api/auth/complete-signup",oa,"POST",onboarding,200,r=>r.data?.ok===true);
    await probe("onboarding-db-unique","01",async()=>{const q=await admin.from("User").select("id,email,username,privacyAcceptedAt").eq("authUserId",oa.authId);assert.equal(q.error,null);assert.equal(q.data.length,1);assert.equal(q.data[0].email,signEmail);assert.equal(q.data[0].username,oa.username);assert.ok(q.data[0].privacyAcceptedAt);const p=await admin.from("Profile").select("id,firstName,lastName,country").eq("userId",q.data[0].id);assert.equal(p.error,null);assert.equal(p.data.length,1);assert.equal(p.data[0].country,"CM");});
  }finally{
    const q=await admin.from("User").select("id,email").eq("authUserId",oa.authId);
    if(q.error||q.data.length>1||q.data.some(x=>x.email!==oa.email))throw Error("ONBOARD_CLEANUP_OWNERSHIP");
    if(q.data.length===1){oa.id=q.data[0].id;oa.appCreated=true;const p=await admin.from("Profile").select("id").eq("userId",oa.id);if(p.error)throw Error("ONBOARD_PROFILE_READ");oa.profiles=p.data.map(x=>["Profile",x.id]);}
  }
  // Only the first three role fixtures take part in the existing matrix loops.
  for(const a of accounts.slice(0,3)){
    await check(a.role+"-cv-initial-absent","15","/api/account/backup/files/cv",a,"GET",undefined,404);
    const bytes=Buffer.from("%PDF-1.4\nB1 test "+run+" "+a.role+"\n%%EOF");
    async function uploadCv(data,name,type){
      const fd=new FormData();fd.append("file",new Blob([data],{type}),name);
      return fetch(base+"/api/account/backup/files/cv",{method:"POST",headers:{authorization:"Bearer "+a.token,"x-jobly-device-id":a.device},body:fd,signal:AbortSignal.timeout(30000)});
    }
    await probe(a.role+"-cv-reject-fake-pdf","15",async()=>{const r=await uploadCv(Buffer.from("not pdf"),"invalid.pdf","application/pdf");assert.equal(r.status,415);});
    await probe(a.role+"-cv-restore-private","15",async()=>{
      const r=await uploadCv(bytes,"b1-"+run+".pdf","application/pdf");
      const q=await admin.from("User").select("cvOriginalStoragePath").eq("id",a.id).single();assert.equal(q.error,null);
      const object=q.data?.cvOriginalStoragePath;
      if(object&&object.startsWith(a.authId+"/backup/")&&object.endsWith("b1-"+run+".pdf"))storagePaths.push(object);
      assert.equal(r.status,200);assert.ok(object&&storagePaths.includes(object));
      const saved=await fetch(base+"/api/account/backup/files/cv",{headers:{authorization:"Bearer "+a.token,"x-jobly-device-id":a.device},signal:AbortSignal.timeout(30000)});
      assert.equal(saved.status,200);assert.ok(saved.headers.get("cache-control")?.includes("no-store"));assert.deepEqual(Buffer.from(await saved.arrayBuffer()),bytes);
      for(const b of accounts.slice(0,3).filter(b=>b!==a)){const denial=await b.client.storage.from("talent-cvs").download(object);assert.ok(denial.error);}
    });
    await check(a.role+"-offline-fresh-offers","15","/api/offline/bootstrap",a,"GET",undefined,200,r=>Array.isArray(r.data?.offers)&&r.data.offers.every(j=>![fixtures.future.id,fixtures.inactive.id,fixtures.deadlineExpired.id].includes(j.id)),{"x-jobly-offline-bootstrap":"1"});
  }
  stage="storage-and-sessions";
  for(const a of accounts.slice(0,3)){
    const object=a.authId+"/b1-"+run+".pdf", bytes=Buffer.from("%PDF-1.4\nB1 isolated fixture "+run+"\n%%EOF");
    storagePaths.push(object);
    await probe(a.role+"-storage-own-upload","00",async()=>{const r=await a.client.storage.from("talent-cvs").upload(object,bytes,{contentType:"application/pdf",upsert:false});assert.equal(r.error,null);});
    await probe(a.role+"-storage-own-read","00",async()=>{const r=await a.client.storage.from("talent-cvs").download(object);assert.equal(r.error,null);assert.equal(Buffer.from(await r.data.arrayBuffer()).toString("hex"),bytes.toString("hex"));});
    for(const b of accounts.slice(0,3).filter(b=>b!==a)){
      await probe(b.role+"-storage-denied-"+a.role,"00",async()=>{const r=await b.client.storage.from("talent-cvs").download(object);assert.ok(r.error);});
      await probe(b.role+"-storage-write-denied-"+a.role,"00",async()=>{const foreign=a.authId+"/b1-denied-"+run+"-"+b.role+".pdf";storagePaths.push(foreign);const r=await b.client.storage.from("talent-cvs").upload(foreign,bytes,{contentType:"application/pdf",upsert:false});assert.ok(r.error);});
    }
    await probe(a.role+"-storage-anonymous-denied","00",async()=>{const r=await client().storage.from("talent-cvs").download(object);assert.ok(r.error);});
    const other=client();
    try {
      const s=await other.auth.signInWithPassword({email:a.email,password:a.password});
      if(s.error||!s.data.session?.access_token)throw Error("SECOND_SESSION");
      const b={token:s.data.session.access_token,device:"b1-second-"+a.role+"-"+run};
      await check(a.role+"-second-device","01","/api/device-sessions",b,"GET",undefined,200,r=>r.data?.devices?.some(d=>d.deviceId===b.device&&d.active));
      await check(a.role+"-revoke-second","01","/api/device-sessions/"+b.device,a,"DELETE",undefined,200);
      await check(a.role+"-revoked-denied","01","/api/device-sessions",b,"GET",undefined,401);
      await check(a.role+"-primary-still-active","01","/api/device-sessions",a,"GET",undefined,200);
    }finally{await other.auth.signOut({scope:"local"}).catch(()=>{});}
  }
  stage="advanced-auth";
  // Reuse existing simulation and device UI recipe on a dedicated synthetic account.
  const talent=accounts.find(a=>a.role==="TALENT");
  const fixturePath=".e2e-b1-advanced-"+run+".json";
  try{
    await writeFile(fixturePath,JSON.stringify({environment:"JOBLY-E2E",projectRef:ref,accounts:[{key:"talent-multidevice",role:"TALENT",purpose:"MULTI_DEVICE_REVOCATION",username:talent.username,email:talent.email,password:talent.password,authUserId:talent.authId}]}),{mode:0o600});
    // The matrix leaves one active device; the advanced recipe checks two free slots.
    const child=spawnSync(process.execPath,["e2e/auth-advanced-browser-smoke.mjs"],{env:{...process.env,E2E_FIXTURE_PATH:fixturePath,E2E_SOURCE_COMMIT:process.env.GITHUB_SHA||""},encoding:"utf8",timeout:240000});
    const report=JSON.parse(await readFile("artifacts/e2e/lot1-auth-advanced-smoke.json","utf8"));
    for(const [name,scenario] of Object.entries(report.scenarios||{})){
      if(scenario.status==="BLOCKED"||scenario.status==="NOT_RUN")blocked("advanced-"+name,"01","Advanced recipe prerequisite not met");
      else record("advanced-"+name,"01",scenario.status==="PASS",null,scenario.status==="PASS"?null:"Existing advanced scenario failed");
    }
    const d=report.scenarios?.MULTI_DEVICE_REVOCATION;
    if(d)console.log(JSON.stringify({multiDeviceDiagnostic:{status:d.status,stage:d.failureStage||d.preflightStage||null,apiHttp:d.deviceListHttp||null,uiHttp:d.deviceUiHttpStatuses||[],errorType:d.error||null,checks:(d.checks||[]).map(({id,status,httpStatus})=>({id,status,httpStatus})),cleanup:d.cleanup}}));
    record("advanced-report-gate","01",child.status===0&&report.status==="PASS");
  }catch{record("advanced-auth-runner","01",false,null,"Advanced runner unavailable or timed out");}
  finally{await rm(fixturePath,{force:true});}

  // Residual B1: existing synthetic accounts only; no global config or provider.
  stage="residual-identity";
  // Roles are not identities: the onboarding account and the original Talent
  // intentionally share a role. Keep both in every profile isolation check.
  const profileActors=accounts.map((actor,index)=>({
    actor,label:actor.role+"-"+(index+1),marker:"B1 residual "+run+" "+(index+1)
  }));
  assert.equal(profileActors.length,4);
  assert.equal(new Set(profileActors.map(x=>x.actor.id)).size,4);
  assert.equal(new Set(profileActors.map(x=>x.actor.authId)).size,4);
  assert.equal(new Set(profileActors.map(x=>x.marker)).size,4);
  // Seed all four markers before cross-account reads, to remove order dependence.
  for(const {actor:a,label,marker} of profileActors){
    await check(label+"-profile-save","01","/api/profile",a,"PUT",{section:"profil",headline:marker},200,r=>r.data?.ok===true);
    await check(label+"-profile-readback","01","/api/profile",a,"GET",undefined,200,r=>r.data?.profile?.headline===marker&&r.data?.user?.id===a.id);
    await probe(label+"-profile-persistence","01",async()=>{const q=await admin.from("Profile").select("headline").eq("userId",a.id).single();assert.equal(q.error,null);assert.equal(q.data.headline,marker);});
  }
  for(const target of profileActors){
    for(const caller of profileActors.filter(x=>x!==target)){
      await check(target.label+"-profile-isolation-"+caller.label,"01","/api/profile?userId="+target.actor.id,caller.actor,"GET",undefined,200,r=>r.data?.user?.id===caller.actor.id&&r.data?.profile?.headline===caller.marker&&r.data?.profile?.headline!==target.marker);
    }
  }
  // Financial access checks require an actual fixture payment, not an undefined ID.
  const paymentActors=profileActors.filter(x=>typeof x.actor.paymentId==="string"&&x.actor.paymentId.length>0);
  assert.equal(paymentActors.length,3);
  for(const {actor:a,label} of paymentActors){
    await check(label+"-refund-forbidden","08","/api/payments/"+a.paymentId+"/refund",a,"POST",{},403);
  }
  // Unknown token, with no external request, no listing creation, no private data.
  await check("public-listing-invalid-token","17","/api/public/recruitment-listing/invalid/pdf",null,"GET",undefined,404);
  await check("public-listing-unknown-token","17","/api/public/recruitment-listing/"+randomUUID()+"/pdf",null,"GET",undefined,404);


  // Existing billing lifecycle: actual authenticated API, synthetic rows only.
  stage="residual-billing";
  {
  const billed=accounts.slice(0,2);
  const t0=Date.now(), past=new Date(t0-86400000).toISOString(),future=new Date(t0+86400000).toISOString();
  async function setOwnedSubscription(a,id,values){
    const q=await admin.from("Subscription").update(values).eq("id",id).eq("userId",a.id).select("id").single();
    assert.equal(q.error,null);assert.equal(q.data.id,id);
  }
  for(const a of billed){
    const product=a.role==="RECRUITER"?"RECRUITER":"TALENT",uri="/api/subscription?productType="+product;
    const id=randomUUID(),pending=randomUUID(),pay=randomUUID();
    const common={userId:a.id,productType:product,billingInterval:"MONTHLY",priceAmount:5000,priceCurrency:"XAF",provider:"SMS_MTN"};
    a.subscriptionIds=[id,pending];
    await write("Subscription",{...common,id,planCode:"START",status:"TRIAL",trialStartedAt:past,trialEndsAt:future});
    await check(product+"-trial-active","08",uri,a,"GET",undefined,200,r=>r.data?.subscription?.plan==="START"&&r.data?.subscription?.status==="TRIAL"&&r.data?.entitlements?.plan==="START");
    await setOwnedSubscription(a,id,{trialEndsAt:past});
    await check(product+"-trial-expired","08",uri,a,"GET",undefined,200,r=>r.data?.subscription?.plan==="FREE"&&r.data?.entitlements?.plan==="FREE");
    await setOwnedSubscription(a,id,{status:"ACTIVE",currentPeriodStart:past,currentPeriodEnd:future});
    await check(product+"-active-rights","08",uri,a,"GET",undefined,200,r=>r.data?.entitlements?.plan==="START");
    await write("Subscription",{...common,id:pending,planCode:"PREMIUM",status:"PENDING"});
    await write("Payment",{id:pay,userId:a.id,subscriptionId:pending,provider:"SMS_MTN",externalId:pay,amount:5000,currency:"XAF",status:"PENDING",idempotencyKey:pay,payerPhone:"237600000001",smsMerchantAccount:"237600000002"});
    await check(product+"-pending-preserves-rights","08",uri,a,"GET",undefined,200,r=>r.data?.subscription?.status==="PENDING"&&r.data?.subscription?.requestedPlan==="PREMIUM"&&r.data?.entitlements?.plan==="START"&&r.data?.payment?.id===pay);
    await check(product+"-pending-blocks-cancel","08",uri,a,"DELETE",undefined,409,r=>r.data?.error==="PENDING_PAYMENT_BLOCKS_CANCELLATION");
    // Fixture transition only; no claim that this exercises settlement.
    const failed=await admin.from("Payment").update({status:"FAILED"}).eq("id",pay).eq("userId",a.id).select("id").single();assert.equal(failed.error,null);
    await setOwnedSubscription(a,pending,{status:"EXPIRED"});
    await check(product+"-cancel-active","08",uri,a,"DELETE",undefined,200,r=>r.data?.subscription?.id===id&&r.data?.subscription?.status==="CANCELED");
    await check(product+"-cancel-revokes-rights","08",uri,a,"GET",undefined,200,r=>r.data?.entitlements?.plan==="FREE");
    await setOwnedSubscription(a,id,{status:"ACTIVE",currentPeriodEnd:past});
    await check(product+"-period-expired","08",uri,a,"GET",undefined,200,r=>r.data?.entitlements?.plan==="FREE");
    await setOwnedSubscription(a,id,{status:"EXPIRED"});
  }
  // Promotion: unique unpublished code, one redemption; no global admin changes.
  const talent=billed[0],recruiter=billed[1],onboard=accounts[3];
  const promoId=randomUUID(),promoCode="B1-"+randomUUID().toUpperCase(),promoHash=createHash("sha256").update(promoCode).digest("hex");
  promoFixtures.push({id:promoId,hash:promoHash,userId:talent.id});
  await write("PromoCode",{id:promoId,code:promoCode,codehash:promoHash,label:"B1 synthetic",sponsorname:"B1 synthetic",sponsortype:"INTERNAL",scope:"TALENT",plancode:"PRO",maxredemptions:1,redemptionscount:0,validfrom:past,expiresat:future,durationdays:1,active:true});
  const redeem="/api/promo/redeem";
  await check("promo-scope-refused","08",redeem,recruiter,"POST",{code:promoCode,productType:"RECRUITER"},403,r=>r.data?.error==="PROMO_SCOPE_MISMATCH");
  await check("promo-redeem-positive","08",redeem,talent,"POST",{code:promoCode,productType:"TALENT"},200,r=>r.data?.activated===true&&r.data?.plan==="PRO");
  await check("promo-entitlement-active","08","/api/subscription?productType=TALENT",talent,"GET",undefined,200,r=>r.data?.subscription?.status==="PROMO"&&r.data?.entitlements?.plan==="PRO");
  await check("promo-quota-refused","08",redeem,onboard,"POST",{code:promoCode,productType:"TALENT"},409,r=>r.data?.error==="PROMO_LIMIT_REACHED");
  await probe("promo-unique-redemption","08",async()=>{const p=await admin.from("PromoCode").select("redemptionscount").eq("id",promoId).eq("codehash",promoHash).single();assert.equal(p.error,null);assert.equal(p.data.redemptionscount,1);const q=await admin.from("PromoRedemption").select("id,userid,grantedplan").eq("promocodeid",promoId);assert.equal(q.error,null);assert.equal(q.data.length,1);assert.equal(q.data[0].userid,talent.id);assert.equal(q.data[0].grantedplan,"PRO");});
  const rev=await admin.from("PromoRedemption").update({revokedat:new Date().toISOString()}).eq("promocodeid",promoId).eq("userid",talent.id).select("id").single();assert.equal(rev.error,null);
  await check("promo-revoked-rights","08","/api/subscription?productType=TALENT",talent,"GET",undefined,200,r=>r.data?.entitlements?.plan==="FREE");

  }
  stage="browser";
  const modulePath=path.resolve(".e2e-tools/node_modules/playwright/index.mjs");
  const {chromium}=await import(pathToFileURL(modulePath).href);
  browser=await chromium.launch({headless:true});

  // Real IndexedDB / WebCrypto in Chromium, using the exact existing TS module.
  // Serve only this test module through a browser-local interception, not an app route.
  await probe("offline-browser-encryption-account-queue","15",async()=>{
    const ts=(await import("typescript")).default;
    const src=await readFile("lib/offline-store.ts","utf8");
    const js=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
    const ctx=await browser.newContext({serviceWorkers:"block"});
    try{
      await ctx.route("**/*",route=>{
        const u=new URL(route.request().url());
        if(u.origin!==base)return route.abort();
        if(u.pathname==="/__b1_offline_module.mjs")return route.fulfill({contentType:"text/javascript",body:js});
        if(u.pathname==="/__b1_offline_fixture")return route.fulfill({contentType:"text/html",body:"<!doctype html><title>Isolated B1 browser storage</title>"});
        return route.abort();
      });
      const p=await ctx.newPage();await p.goto(base+"/__b1_offline_fixture");
      await p.evaluate(async()=>{
        const m=await import("/__b1_offline_module.mjs");
        const assertBrowser=(ok,msg)=>{if(!ok)throw Error(msg);};
        const u="b1-browser-a",auth="b1-auth-a",now=Date.now(),secret="B1-SYNTHETIC-PRIVATE-CV";
        const snap={userId:u,authUserId:auth,generatedAt:new Date(now).toISOString(),expiresAt:new Date(now+60000).toISOString(),user:{marker:secret},profile:{},experiences:[],skills:[],education:[],applications:[],offers:[]};
        await m.saveOfflineSnapshot(snap);
        await m.saveOfflineDocument(u,new Blob([secret],{type:"application/pdf"}));
        const op={id:"b1-op",type:"profile.update",createdAt:new Date(now).toISOString(),payload:{headline:secret}};
        await m.enqueueOfflineOperation(u,op);await m.enqueueOfflineOperation(u,op);
        const db=await new Promise((resolve,reject)=>{const q=indexedDB.open("jobly-offline-v1",1);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});
        const records=await new Promise((resolve,reject)=>{const q=db.transaction("records","readonly").objectStore("records").getAll();q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});
        const keys=await new Promise((resolve,reject)=>{const q=db.transaction("keys","readonly").objectStore("keys").getAll();q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});db.close();
        assertBrowser(records.length===3&&records.every(r=>r.ciphertext instanceof ArrayBuffer&&r.iv.byteLength===12&&!new TextDecoder().decode(r.ciphertext).includes(secret)),"ciphertext");
        assertBrowser(keys.length===1&&keys[0].key.extractable===false,"nonextractable key");
        assertBrowser((await m.getOfflineSnapshot(u,auth)).user.marker===secret,"own snapshot");
        assertBrowser(await m.getOfflineSnapshot(u,"other-auth")===null,"wrong identity");
        assertBrowser(await m.getOfflineSnapshot("other-account","other-auth")===null,"other account");
        assertBrowser((await m.getPendingOfflineOperations(u)).length===1,"queue dedupe");
        assertBrowser((await m.getPendingOfflineOperations("other-account")).length===0,"other queue");
        assertBrowser(await (await m.getOfflineDocument(u)).text()===secret,"CV restoration");
        assertBrowser(await m.getOfflineDocument("other-account")===null,"CV isolation");
        window.__b1Offline=m;
      });
      await ctx.setOffline(true);
      await p.evaluate(async()=>{
        const m=window.__b1Offline;
        if(!(await m.getOfflineSnapshot("b1-browser-a","b1-auth-a")))throw Error("offline snapshot");
        if((await m.getPendingOfflineOperations("b1-browser-a")).length!==1)throw Error("offline queue");
      });
      await ctx.setOffline(false);
      await p.evaluate(async()=>{
        const m=window.__b1Offline;
        await m.removePendingOfflineOperations("b1-browser-a",["b1-op"]);
        if((await m.getPendingOfflineOperations("b1-browser-a")).length)throw Error("queue ack");
        await m.clearOfflineData("b1-browser-a","b1-auth-a");
        if(await m.getOfflineSnapshot("b1-browser-a","b1-auth-a"))throw Error("snapshot cleanup");
        if(await m.getOfflineDocument("b1-browser-a"))throw Error("CV cleanup");
        if(m.getOfflineUserId("b1-auth-a"))throw Error("identity cleanup");
      });
    }finally{await ctx.close();}
  });
  for(const language of ["fr","en"]){
    await probe("language-persisted-"+language,"17",async()=>{
      const ctx=await browser.newContext({serviceWorkers:"block"});
      try{
        await ctx.addInitScript(lang=>localStorage.setItem("jobly-lang",lang),language);
        await ctx.route("**/*",r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
        const p=await ctx.newPage();await p.goto(base,{waitUntil:"domcontentloaded"});
        await p.waitForFunction(lang=>document.documentElement.lang===lang&&document.documentElement.getAttribute("data-lang")===lang,language,{timeout:15000});
        await p.reload({waitUntil:"domcontentloaded"});
        await p.waitForFunction(lang=>document.documentElement.lang===lang&&document.documentElement.getAttribute("data-lang")===lang,language,{timeout:15000});
      }finally{await ctx.close();}
    });
  }

  for(const locale of ["fr-FR","en-GB"])for(const width of [320,360,390,414,639,768,1024,1440]){
    await probe("viewport-"+locale+"-"+width,"17",async()=>{
      const context=await browser.newContext({viewport:{width,height:844},locale,reducedMotion:"reduce",serviceWorkers:"block"});
      try{
        // Block all third-party browser requests. No provider, OAuth or telemetry.
        await context.route("**/*",r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
        const page=await context.newPage();
        const res=await page.goto(base,{waitUntil:"domcontentloaded",timeout:20000});assert.equal(res.status(),200);
        await page.locator('img[alt="JOBLY — Your Career OS"]').waitFor({state:"visible",timeout:10000});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        await page.getByRole("button",{name:locale==="fr-FR"?"Français":"English",exact:true}).click();
        const form=page.locator(".jobly-login-form");
        await form.waitFor({state:"visible",timeout:10000});
        assert.equal(await form.count(),1);
        const panel=await page.locator(".jobly-entry-panel").boundingBox(), tips=await page.locator(".jobly-entry-floating-messages").boundingBox();
        assert.ok(panel&&tips,"Unified entry panel and editorial track must exist");
        assert.equal(await page.locator(".jobly-entry-floating-tip").count(),25);
        assert.ok(width>1000 ? tips.x+tips.width<=panel.x+1 : tips.y>=panel.y+panel.height-1,"Editorial track must not overlap the central panel");
        const username=form.locator('input[autocomplete="username"]');
        const password=form.locator('input[autocomplete="current-password"]');
        await username.waitFor({state:"visible",timeout:10000});
        await password.waitFor({state:"visible",timeout:10000});
        await username.focus();
        await page.keyboard.press("Tab");
        assert.ok(await password.evaluate(el=>document.activeElement===el),"Keyboard navigation must reach the password field");
        assert.equal(await page.locator(".jobly-entry-visual img").count(),1);
      }finally{await context.close();}
    });
  }
  for(const route of ["/legal/privacy","/legal/terms","/decouvrir-jobly","/download"]){
    await probe("public-page-"+route,"17",async()=>{const ctx=await browser.newContext({serviceWorkers:"block"});try{await ctx.route("**/*",r=>new URL(r.request().url()).origin===base?r.continue():r.abort());const p=await ctx.newPage();const r=await p.goto(base+route,{waitUntil:"domcontentloaded",timeout:20000});assert.equal(r.status(),200);assert.ok((await p.locator("body").innerText()).trim().length>30);}finally{await ctx.close();}});
  }
  // Wait for hydration and assert the actual expired-link state, not a transient Suspense placeholder.
  for(const suffix of ["","?token_hash=invalid-b1-token&type=recovery"]){
    await probe("public-page-/auth/reset-password"+(suffix?"-expired":"-missing"),"17",async()=>{
      const ctx=await browser.newContext({serviceWorkers:"block"});
      try{
        await ctx.route("**/*",r=>{
          const u=new URL(r.request().url());
          if(u.origin===base)return r.continue();
          if(u.origin===url&&u.pathname==="/auth/v1/verify")return r.fulfill({status:400,contentType:"application/json",body:JSON.stringify({code:"otp_expired",message:"Token expired"})});
          return r.abort();
        });
        const p=await ctx.newPage();const res=await p.goto(base+"/auth/reset-password"+suffix,{waitUntil:"domcontentloaded",timeout:20000});
        assert.equal(res.status(),200);
        await p.getByRole("heading",{name:"Nouveau mot de passe"}).waitFor({state:"visible",timeout:15000});
        await p.getByText(/Le lien de récupération est invalide ou a expiré/i).waitFor({state:"visible",timeout:15000});
        assert.equal(await p.locator('input[autocomplete="new-password"]').count(),0);
        await p.getByRole("button",{name:/Retour à la connexion/}).click();
        await p.waitForURL(base+"/",{timeout:15000});
      }finally{await ctx.close();}
    });
  }
} catch {record("execution-"+stage,"00",false,null,"Execution interrupted; see stage");}
finally{
  await browser?.close().catch(e=>cleanupFailure("browser",e));
  for(const obj of storagePaths){try{const r=await admin.storage.from("talent-cvs").remove([obj]);if(r.error)throw Error("STORAGE_CLEANUP");const d=await admin.storage.from("talent-cvs").download(obj);if(!d.error)throw Error("STORAGE_REMAINS");}catch(e){cleanupFailure("storage",e);}}
  for(const j of jobs){try{const d=await admin.from("Job").delete().eq("id",j.id).eq("sourceUrl",j.sourceUrl);if(d.error)throw Error("JOB_CLEANUP");const q=await admin.from("Job").select("id").eq("id",j.id).maybeSingle();if(q.error||q.data)throw Error("JOB_REMAINS");}catch(e){cleanupFailure("job",e);}}
  for(const p of promoFixtures){try{
    const own=await admin.from("PromoCode").select("id,codehash").eq("id",p.id).maybeSingle();
    if(own.error)throw Error("PROMO_READ");
    if(!own.data)continue;
    if(own.data.codehash!==p.hash)throw Error("PROMO_OWNERSHIP");
    const red=await admin.from("PromoRedemption").select("userid").eq("promocodeid",p.id);
    if(red.error||red.data.some(x=>x.userid!==p.userId))throw Error("PROMO_REDEMPTION_OWNERSHIP");
    const del=await admin.from("PromoCode").delete().eq("id",p.id).eq("codehash",p.hash);if(del.error)throw Error("PROMO_DELETE");
    for(const [table,col] of [["PromoCode","id"],["PromoRedemption","promocodeid"]]){const q=await admin.from(table).select("id",{count:"exact",head:true}).eq(col,p.id);if(q.error||q.count!==0)throw Error("PROMO_REMAINS");}
  }catch(e){cleanupFailure("promo",e);}}
  for(const a of accounts.reverse()){
    try{
      await a.client?.auth.signOut({scope:"local"}).catch(()=>{});
      const got=await admin.auth.admin.getUserById(a.authId);
      if(got.error||got.data.user?.email!==a.email||got.data.user?.app_metadata?.e2e_ci_run!==run)throw Error("OWNERSHIP");
      if(a.appCreated){
        const own=await admin.from("User").select("id,authUserId,email").eq("id",a.id).maybeSingle();
        if(own.error||own.data?.authUserId!==a.authId||own.data.email!==a.email)throw Error("APP_OWNERSHIP");
        for(const [table,id] of a.profiles){const del=await admin.from(table).delete().eq("id",id).eq("userId",table==="RecruiterProfile"?a.authId:a.id);if(del.error)throw Error("PROFILE_CLEANUP");}
        // Subscription has no User FK in JOBLY-E2E. Delete exactly the tracked
        // synthetic subscriptions before the parent; Payment FK uses SET NULL.
        await cleanupOwnedSubscriptions(admin,a.id,a.subscriptionIds||[]);
        // FK cascades remove only this synthetic user's Payment, OfflineSyncReceipt and device sessions.
        const del=await admin.from("User").delete().eq("id",a.id).eq("authUserId",a.authId).eq("email",a.email);if(del.error)throw Error("APP_CLEANUP");
        const remains=await admin.from("User").select("id").eq("id",a.id).maybeSingle();if(remains.error||remains.data)throw Error("APP_REMAINS");
        for(const table of ["Payment","Subscription","OfflineSyncReceipt","UserDeviceSession","Profile","Partner"]){const c=await admin.from(table).select("id",{count:"exact",head:true}).eq("userId",a.id);if(c.error||c.count!==0)throw Error("CHILD_REMAINS_"+table);}
        const rp=await admin.from("RecruiterProfile").select("id",{count:"exact",head:true}).eq("userId",a.authId);if(rp.error||rp.count!==0)throw Error("RECRUITER_REMAINS");
      }
      const del=await admin.auth.admin.deleteUser(a.authId,false);if(del.error)throw Error("AUTH_CLEANUP");
      const absent=await admin.auth.admin.getUserById(a.authId);if(absent.data?.user||absent.error?.status!==404)throw Error("AUTH_REMAINS");
    }catch(e){cleanupFailure("account-"+a.role,e);}
  }
}
if(accounts.length!==4)cleanupFailure("account-count",Error("EXPECTED_FOUR_FIXTURES"));
record("cleanup-confirmed","00",cleanup,null,cleanup?null:cleanupIssues.map(x=>x.stage+":"+x.code).join("; "));
const summary={executed:checks.filter(c=>c.status!=="BLOCKED").length,passed:checks.filter(c=>c.status==="PASS").length,failed:checks.filter(c=>c.status==="FAIL").length,blocked:checks.filter(c=>c.status==="BLOCKED").length};
const report={scope:"B1 finite cross-role and boundary matrix",environment:"JOBLY-E2E",projectRef:ref,commit:process.env.GITHUB_SHA,summary,cleanupVerified:cleanup,cleanupIssues,checks,
  exclusions:["Historical passwords","Real payment and merchant pairing","Real external messages/OAuth","Admin success (no elevated fixture)","Positive deployed Edge scheduler/crawl","Full native/offline browser restoration","Out-of-B1 business modules"]};
await mkdir("artifacts/e2e",{recursive:true});await writeFile("artifacts/e2e/b1-interaction-matrix.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({summary,cleanupVerified:cleanup,cleanupIssues,failed:checks.filter(c=>c.status!=="PASS").map(c=>({id:c.id,lot:c.lot,http:c.http,reason:c.reason}))},null,2));
if(summary.failed||summary.blocked||!cleanup)process.exitCode=1;
