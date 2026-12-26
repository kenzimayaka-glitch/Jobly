// Jobly · non-régression des scénarios découverts au 8ff52779 · Node.js 24
// Les assertions vérifient ici le comportement corrigé du serveur et la sélection du compteur.
// Les accès aux services externes sont remplacés en mémoire.
// Les jeux de données API reprennent ceux de scripts/jobly-117-commercial-api.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";

// Android transport contracts against the actual handlers. Only local objects are used.
// The in-memory RPC responses exercise the HTTP contract, not production SQL execution.
const user = role => ({id:crypto.randomUUID(),authUserId:crypto.randomUUID(),role,country:"CM"});
const talent=user("TALENT"), recruiter=user("RECRUITER"), other=user("RECRUITER");
const request=(account,body={},url="https://jobly.test/api")=>({
  auth:{id:account.authUserId},url,nextUrl:new URL(url),json:async()=>body,
  headers:new Headers({"x-jobly-android-metrics":"1","idempotency-key":body.requestId||""}),
});
const context=id=>({params:Promise.resolve({id})});
function code(path) {
  const raw=readFileSync(path,"utf8").replace(/^\s*import [^;]+;/gm,"").replace(/^export /gm,"");
  return stripTypeScriptTypes(raw,{mode:"transform"});
}
function fixture() {
  const tables={
    User:[{...talent,cvOriginalStoragePath:talent.authUserId+"/"+crypto.randomUUID()+".pdf",
      cvOriginalUploadedAt:"2026-01-02T10:30:00Z",cvOriginalFileName:"qa.pdf"},recruiter,other],
    RecruiterJob:[],RecruiterProfile:[],Job:[],Application:[],jobly_direct_receipts:[],
    Profile:[{userId:talent.id,headline:"QA"}],Experience:[],Skill:[],Education:[],
    Subscription:[],Payment:[],PaymentSmsProviderConfig:[],PaymentSmsDevice:[],
    PaymentSmsOrderConfig:[],IdempotencyKey:[],PaymentSmsReceipt:[],
  };
  const db={from(name){
    assert.ok(tables[name],name);
    const checks=[];
    let patch,insert,one=false,fields="*",count=Infinity;
    return {
      select(value){fields=value;return this;},order(){return this;},limit(n){count=n;return this;},
      eq(k,v){checks.push(row=>k==="recruiterJob.recruiterUserId"?
        tables.RecruiterJob.some(j=>j.id===row.recruiterJobId&&j.recruiterUserId===v):row[k]===v);return this;},
      is(k,v){return this.eq(k,v);},in(k,v){checks.push(row=>v.includes(row[k]));return this;},
      lte(k,v){checks.push(row=>row[k]<=v);return this;},
      single(){one=true;return this;},maybeSingle(){one=true;return this;},
      update(value){patch=value;return this;},insert(value){insert=structuredClone(value);return this;},
      then(resolve,reject){
        try{
          if(insert){
            if(name==="RecruiterJob")insert.createdAt=new Date().toISOString();
            tables[name].push(insert);
          }
          const rows=insert?[insert]:tables[name].filter(row=>checks.every(check=>check(row))).slice(0,count);
          if(patch)for(const row of rows)Object.assign(row,patch);
          const data=rows.map(row=>fields.startsWith("*")?{...row}:Object.fromEntries(fields.split(",").map(k=>[k,row[k]])));
          resolve({data:one?data[0]??null:data,error:null});
        }catch(e){reject(e);}
      },
    };
  }};
  const bindings={
    NextResponse:Response,URL,Buffer,crypto,adminClient:()=>db,
    process:{env:{JOBLY_ANDROID_OFFER_QA:"enabled",NEXT_PUBLIC_SUPABASE_URL:"https://ofqqrryamslxoqkklraw.supabase.co"}},
    getAuthUser:async req=>req.auth,ensureUser:async(_,auth)=>tables.User.find(row=>row.authUserId===auth.id),
    newId:crypto.randomUUID,cleanStrings:()=>[],enforceApiRateLimit:async()=>null,
    resolveBillingProductType:async()=>"TALENT",getPlan:()=>({}),getPrice:()=>1000,
    getEntitlements:()=>({applicationsPerWeek:3}),getRecruiterEntitlements:()=>({}),
    getActivePlanCode:async()=>"FREE",isTestUnlimited:()=>false,
    resolveEffectivePublicationDate:()=>({visible:true}),
    resolveApplicationContact:()=>({email:"contact@example.test"}),
    prepareApplication:async()=>({channel:{channel:"EMAIL"},letter:"PRIVATE DRAFT"}),
    resolveActiveEntitlements:async()=>{
      const subscription=tables.Subscription.find(s=>s.status==="ACTIVE");
      return {subscription,planCode:subscription?.planCode??"FREE"};
    },
  };
  const handler=(route,methods,helpers=[])=>runInNewContext(
    [...helpers,"app/api/"+route+"/route.ts"].map(code).join("\n")+"\n;({"+methods+"})",{...bindings});
  return {db,tables,handler,bindings};
}
test("R06 Répétition de commande après activation puis annulation",async()=>{
  const {db,tables,handler}=fixture();
  const api=handler("subscription","GET,POST,DELETE",["lib/paymentSms/config.ts","lib/idempotency.ts"]);
  const verify=handler("payments/[id]/verify","POST");
  const merchant={provider:"SMS_MTN",merchantAccount:"237600000000",merchantCode:"QA_ONLY",isActive:true};
  tables.PaymentSmsProviderConfig.push(merchant);
  const payload={requestId:crypto.randomUUID(),plan:"START",interval:"MONTHLY",phone:"600000001",
    provider:"SMS_MTN",productType:"TALENT",quotedXaf:1000};
  const create=()=>api.POST(request(talent,payload));
  const snapshot=async()=> (await api.GET(request(talent))).json();
  const cancel=()=>api.DELETE(request(talent));
  assert.equal((await create()).status,503);
  assert.equal(tables.Payment.length,0);
  const receiver={provider:merchant.provider,merchantAccount:merchant.merchantAccount,
    senderIds:["QA"],status:"ACTIVE",revokedAt:null};
  tables.PaymentSmsDevice.push(receiver);
  const created=await create();
  assert.equal(created.status,201);
  const order=await created.json();
  assert.equal(order.entitlementGranted,false);
  assert.equal(order.checkout.amount,payload.quotedXaf);
  assert.equal(order.checkout.paymentReference,order.payment.id);
  assert.equal(order.subscription.id,order.payment.subscriptionId);
  assert.equal((await create()).status,201);
  assert.equal(tables.Payment.length,1);
  assert.equal((await cancel()).status,409);
  for(const [object,key,value] of [[receiver,"status","REVOKED"],[merchant,"isActive",false],
    [merchant,"merchantCode","ROTATED"],[merchant,"merchantAccount","237600000002"]]){
    const old=object[key];
    object[key]=value;
    const pending=await snapshot();
    assert.equal(pending.payment.id,order.payment.id);
    assert.equal(pending.checkout,null);
    assert.ok([409,503].includes((await create()).status));
    object[key]=old;
  }
  assert.equal(tables.Payment.length,1);
  const restored=await snapshot();
  assert.equal(restored.checkout.paymentCode,order.checkout.paymentCode);
  assert.equal(restored.payment.subscriptionId,order.subscription.id);
  assert.equal(restored.subscription.requestedPlan,payload.plan);
  const payment=tables.Payment[0],plan=tables.Subscription[0];
  const refresh=(actor,body={})=>verify.POST(request(actor,body),context(payment.id));
  assert.equal((await refresh(other)).status,404);
  assert.equal((await (await refresh(talent)).json()).matched,false);
  const receipt={transactionId:"QA0001",provider:merchant.provider,id:"receipt",
    status:"SUCCESSFUL",processingStatus:"RECEIVED",merchantAccount:merchant.merchantAccount,
    amount:payment.amount,currency:payment.currency,payerPhone:payment.payerPhone};
  tables.PaymentSmsReceipt.push(receipt);
  const reference={transactionId:receipt.transactionId};
  let finalized=0;
  db.rpc=async(name,args)=>{
    assert.equal(name,"finalize_payment_from_sms");
    assert.equal(args.p_user_id,talent.id);
    assert.equal(args.p_receipt_id,receipt.id);
    assert.equal(args.p_payment_id,payment.id);
    finalized++;
    payment.status="SUCCESSFUL";
    plan.status="ACTIVE";
    return {data:{payment}};
  };
  for(const [key,value] of [["amount",1],["currency","EUR"],["merchantAccount","237600000003"],["payerPhone","237600000004"]]){
    const old=receipt[key];receipt[key]=value;
    assert.equal((await refresh(talent,reference)).status,409);
    receipt[key]=old;
  }
  assert.equal(finalized,0);
  const reply=await (await refresh(talent,reference)).json();
  assert.equal(reply.matched,true);
  assert.equal(reply.payment.smsMerchantAccount,order.checkout.merchantAccount);
  assert.equal(reply.payment.amount,order.checkout.amount);
  assert.equal(reply.payment.subscriptionId,order.subscription.id);
  const active=(await snapshot()).subscription;
  assert.equal(active.id,order.subscription.id);
  assert.equal(active.plan,payload.plan);
  assert.equal(active.status,"ACTIVE");
  assert.equal((await (await refresh(talent,reference)).json()).idempotent,true);
  assert.equal(finalized,1);
  await replay();assert.equal((await cancel()).status,200);
  assert.equal(plan.status,"CANCELED"); await replay();
  async function replay(){
   const rep = await create(), r=await rep.json();
   console.log('R06',plan.status, payment.status,rep.status,r.error,'code',!!r.checkout?.paymentCode,'commandes',tables.Payment.length)
   assert.equal(rep.status,409);assert.equal(r.error,"PAYMENT_STATE_CHANGED");assert.equal(r.checkout,undefined);assert.equal(r.payment,undefined); assert.equal(tables.Payment.length,1);
  }
  assert.equal((await snapshot()).subscription.plan,"FREE");
});
test("R01 inscription interrompue, retour avec preuve revalidée simulée",async()=>{
 const {bindings,handler}=fixture();
 const mail='qa@example.test';
 let t;
 Object.assign(bindings.process.env,{NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'local',NEXT_PUBLIC_JOBLY_IDENTITY_V2_ENABLED:'true'});
 const usr={id:'QA',email:mail,email_confirmed_at:new Date().toISOString(),app_metadata:{provider:'email'},identities:[{provider:'email'}]};
 Object.assign(bindings,{managedAccessAllowed:async()=>true,assertPasswordNotPwned:async()=>{},validateIdentityPassword:()=>null,isProviderEmailOtp:()=>true,normalizeRecoveryEmail:v=>v,createClient:()=>({auth:{verifyOtp:async()=>({data:{user:{...usr,created_at:new Date(Date.now()-t).toISOString()},session:{}}}),updateUser:async()=>({data:{user:usr}}),signOut:async()=>{}}})});
 const a=handler("auth/android-signup","POST");
 for(const n of [9,11]){
 t=n*60000;const r=request(talent,{action:"confirm",email:mail,password:"fixture",privacyAccepted:true});r.headers.set('content-type','application/json');
 const result=await a.POST(r);console.log("R01",n,result.status);assert.equal(result.status,200)}
});
test("R02 fiche, préparation et remise au transport simulé",async()=>{
 const {bindings,handler,tables,db}=fixture();
 Object.assign(bindings,{normalizeJobIdentity:x=>x,normalizeJobContent:x=>x,parseJobDetailSections:()=>({}),checkWeeklyApplicationQuota:async()=>({allowed:true}),decryptToken:()=>"qa",prepareApplication:async()=>({channel:{channel:"EMAIL"},letter:"QA",tailoredCvText:"QA"})});
 db.rpc=(name,args)=>({single:async()=>{const row=args.p_application;tables.Application.push(row);return{data:row}}});
 const detail=handler("jobs/[id]","GET",["supabase/functions/_shared/job-freshness.ts"]);
 const offerChecks=["supabase/functions/_shared/job-freshness.ts","lib/applicationOffer.ts"]; const apply=handler("applications","POST",offerChecks);
 let sends=0;
 bindings.localTransport=async()=>{sends++;return {messageId:"QA",threadId:"QA"}};
 const submit=runInNewContext(offerChecks.map(code).join("\n")+"\n"+code("app/api/applications/[id]/submit/route.ts")+'\n;renderCvPdf=async()=>Buffer.from("simulated");sendGmail=localTransport;({POST})',{...bindings});
 tables.CandidateGmailConnection=[{userId:talent.id,encryptedAccessToken:"qa",accessTokenExpiresAt:new Date(Date.now()+7200000).toISOString(),googleEmail:"qa@example.test"}];
 for (const k of ["ancien","cloture","echu","retire","temoin"]) {
 const source=k==="cloture"?"recruiter":"discovery";const dt=new Date(Date.now()-(k==="ancien"?90:1)*86400000).toISOString();
 const job={id:crypto.randomUUID(),title:"QA",description:"QA",createdAt:dt,sourcePublishedAt:dt,deadline:new Date(Date.now()+86400000).toISOString(),isActive:true,applicationReady:true,status:'published',applicationProfile:{applicationEmail:'qa@example.test'}};
 tables[source==="recruiter"?"RecruiterJob":"Job"].push(job);
 if (k==="ancien"){
 const resp=await detail.GET(request(talent,{},"https://jobly.test/api?source=discovery"),context(job.id)); const json=await resp.json();console.log('R02 fiche',resp.status,json.job?.offerStatus,json.message);assert.equal(json.job?.offerStatus,'EXPIRED')}
 const res=await apply.POST(request(talent,{source,jobId:job.id}));
 const {application,message}=await res.json();console.log('R02',k,res.status,application?.status,message);if(k==="ancien"){assert.equal(res.status,410);assert.equal(sends,0);continue}
 assert.equal(res.status,200);
 if (k==='cloture')job.status='closed';
 if (k==='echu')job.deadline=new Date(Date.now()-60000).toISOString();
 if (k==='retire')job.isActive=false;
 const prev=sends;
 const response=await submit.POST(request(talent),context(application.id));const ret=await response.json();
 console.log("R02 transport local",response.status,ret.application?.status,ret.message,sends-prev);
 assert.equal(sends-prev,k==="temoin"?1:0);assert.equal(response.status,k==="temoin"?200:410);assert.equal(tables.Application.at(-1).status,k==="temoin"?"SUBMITTED":"USER_REVIEW")
 }
});
test("R07 crédits J’IA, contrôle de stabilité de la clé transmise au RPC, à 2 secondes",async()=>{
 for(const m of [false,true]){
 const {bindings,db,tables}=fixture();
 const now=Date.parse('2026-12-26T08:00:00Z');let delta=0;
 const account=tables.User[0];account.privacyAcceptedAt=new Date(now-60000).toISOString();
 Object.assign(tables,{AiUsage:[],JiaIntelligenceTrace:[],AuditLog:[],JiaEvent:[],jia_memory_unified:m?[{user_id:account.id,id:"qa",memory_type:"test",confidence:0.8,content:{key:"k",value:"test"},last_seen_at:new Date(now-86400000).toISOString()}]:[]});
 Object.assign(bindings.process.env,{NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"local"});
 Object.assign(bindings,{JIA_NAME:"QA",AI_OPERATION_COST:{MATCHING:1},AI_CREDITS_BY_PLAN:{FREE:12},Date:class extends Date{static now(){return now+delta}},AbortSignal,
 buildCareerBrainContext:async()=>({careerTwin:{gaps:[]}}),fetch:async()=>Response.json({ok:true,provider:"SIMULATION",model:"QA",output:{confidence:"MEDIUM"}})});
 const reservations=[];
 db.rpc=async(name,args)=>{assert.equal(name,"reserve_ai_credit");const key=args.p_request_hash;reservations.push(key);let row=tables.AiUsage.find(x=>x.requestHash===key);if(!row){row={id:crypto.randomUUID(),userId:account.id,requestHash:key};tables.AiUsage.push(row)}
 return {data:{allowed:true,remaining_credits:12-tables.AiUsage.length,usage_id:row.id}}};
 const {runAiGateway}=runInNewContext(code('lib/jiaContext.ts')+'\n'+code('lib/aiGateway.ts')+'\n;({runAiGateway})',bindings);
 for(delta of [0,0,2000]){
 const r=request(talent);r.headers.set("authorization","simulated");const result=await runAiGateway(r,'MATCHING',{jobId:"qa",jobTitle:"assistant"});assert.equal(result.ok,true)}
 console.log("R07 mémoire",m,"appels",reservations.length,"clés distinctes",new Set(reservations).size);
 assert.equal(reservations.length,3);assert.equal(reservations[0],reservations[1]);assert.equal(new Set(reservations).size,1)
 }
});

test("R05 Candidature directe et refus du nouveau candidat après clôture",async()=>{
  const {db,tables,handler}=fixture();
  const jobs=handler("recruiter/jobs","GET,POST",["lib/recruiterMarket.ts"]);
  const edit=handler("recruiter/jobs/[id]","PATCH",["lib/recruiterMarket.ts"]);
  const detail=handler("jobs/[id]","POST");
  const inbox=handler("recruiter/applications","GET");
  const create=await jobs.POST(request(recruiter,{title:"QA",description:"Test",status:"draft",joblyCvOnly:true}));
  assert.equal(create.status,201);
  const {job}=await create.json();
  assert.equal(job.status,"draft");
  assert.equal(job.applicationProfile.adapterKey,"JOBLY_ATS_CV_ONLY");
  const modify=(actor,status)=>edit.PATCH(request(actor,{status}),context(job.id));
  const action=(actor,verb,args={})=>detail.POST(request(actor,
    {action:verb,source:"recruiter",owner:actor.authUserId,...args}),context(job.id));
  assert.equal((await action(talent,"prepare")).status,410);
  assert.equal((await modify(other,"published")).status,404);
  assert.equal((await modify(recruiter,"published")).status,200);
  const pdf="%PDF-1.4\n%%EOF";
  db.storage={getBucket:async()=>({data:{public:false}}),from:()=>({download:async path=>{
    assert.equal(path,tables.User[0].cvOriginalStoragePath);
    return {data:new Blob([pdf])};
  }})};
  let views=0;
  db.rpc=async(name,p)=>{
    if(name==="jobly_view_counts"){
      assert.equal(p.owner_id,recruiter.id);
      return {data:[{offer_id:job.id,views}]};
    }
    assert.equal(name,"jobly_android_offer");
    assert.equal(p.actor,talent.id);
    assert.equal(p.offer_id,job.id);
    assert.equal(p.revision,tables.RecruiterJob[0].updatedAt);
    if(p.operation==="render"){views++;return {data:{state:"RECORDED"}};}
    assert.equal(p.operation,"apply");
    assert.equal(p.weekly,3);
    assert.equal(Buffer.from(p.pdf,"base64").toString(),pdf);
    const submittedAt=new Date().toISOString();
    tables.Application.push({id:p.candidate_id,userId:p.actor,recruiterJobId:p.offer_id,submittedAt,
      status:"SUBMITTED",sourceType:"JOBLY",viewedAt:null});
    tables.jobly_direct_receipts.push({application:p.candidate_id,recruiter:recruiter.id,
      candidate_account:p.actor,sent_at:submittedAt,document:"\\x"+Buffer.from(pdf).toString("hex")});
    return {data:{state:"RECEIVED",reference:p.candidate_id,submittedAt}};
  };
  const ready=await (await action(talent,"prepare")).json();
  assert.equal(ready.state,"READY");
  assert.equal(ready.file,"qa.pdf");
  const {revision,version}=ready;
  assert.equal((await action(talent,"render",{revision,rendered:true})).status,200);
  assert.equal((await (await jobs.GET(request(recruiter))).json()).jobs[0].views,1);
  for(const args of [{revision,version},{revision,version:"old",consent:true},{revision:"old",version,consent:true}]){
    assert.equal((await action(talent,"apply",args)).status,409);
  }
  const first=await (await action(talent,"apply",{revision,version,consent:true})).json();
  assert.equal(first.state,"RECEIVED");
  assert.ok(first.reference && first.submittedAt);
  const retry=await action(talent,"apply",{revision,version,consent:true});
  assert.equal((await retry.json()).reference,first.reference);
  assert.equal(tables.Application.length,1);
  const doc=actor=>action(actor,"document",{reference:first.reference});
  assert.equal((await doc(other)).status,403);
  assert.equal(await (await doc(recruiter)).text(),pdf);
  assert.deepEqual((await (await inbox.GET(request(other))).json()).applications,[]);
  const list=(await (await inbox.GET(request(recruiter))).json()).applications;
  assert.equal(list.length,1);
  assert.equal(list[0].directCvAvailable,true);
  assert.equal(list[0].status,"ACKNOWLEDGED");
  assert.equal((await modify(recruiter,"closed")).status,200);
  assert.equal((await action(talent,"render",{revision,rendered:true})).status,410);
  assert.equal((await (await action(talent,"prepare")).json()).reference,first.reference);
  const newTalent=user("TALENT");
  tables.User.push({...newTalent,cvOriginalStoragePath:newTalent.authUserId+"/"+crypto.randomUUID()+".pdf",cvOriginalUploadedAt:version,cvOriginalFileName:"qa.pdf"});
  const closedApply=await action(newTalent,"apply",{revision,version,consent:true});
  console.log("R05 seconde personne, offre close",closedApply.status,"nombre de dossiers",tables.Application.length);
  assert.equal(closedApply.status,410);assert.equal(tables.Application.length,1);
  tables.jobly_direct_receipts[0].candidate_account=other.id;
  assert.equal((await doc(recruiter)).status,404);
  const wrong=await action(talent,"prepare");
  assert.equal(wrong.status,409);
  assert.equal((await wrong.json()).state,"EXISTING");
});
test("R04 nombre de candidatures envoyées, données API et règle Android",async()=>{
 const {tables,handler}=fixture();const jobs=handler("applications","GET");
 const folder='apps/android/app/src/main/java/com/jobly/android/';
 const direct=readFileSync(folder+'DirectTalent.kt','utf8');
 const label=readFileSync(folder+'NativeTalentHomeScreen.kt','utf8');
 assert.ok(direct.includes("::talentSentCount")); assert.ok(!direct.includes('read(Desk.FILES)?.optJSONArray("applications")?.length()'));
 assert.ok(label.includes('NativeTalentHomeContract.count(data.applications)'));
 const dto={id:crypto.randomUUID(),userId:talent.id,recruiterJobId:crypto.randomUUID(),status:"USER_REVIEW",submittedAt:null};
 tables.Application.push(dto);
 for(const sent of [0,1]){
 if(sent){dto.submittedAt=new Date().toISOString();dto.status="SUBMITTED"}
 const reply=await (await jobs.GET(request(talent))).json();
 console.log("R04",dto.status,"taille du tableau",reply.applications.length,"envoyées selon API",reply.counters.envoyees);
 assert.equal(reply.applications.length,1);assert.equal(reply.counters.envoyees,sent);
 }
});
