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
    RecruiterJob:[],RecruiterProfile:[],Job:[],JobHarvestCapture:[],Application:[],jobly_direct_receipts:[],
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
      update(value){patch=value;return this;},insert(value){insert={...value};return this;},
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
    [...helpers,"app/api/"+route+"/route.ts"].map(code).join("\n")+"\n;({"+methods+"})",bindings);
  return {db,tables,handler};
}

test("R04 classic applications populate SQL NOT NULL fields and stay private before submission",async()=>{
  const {db,tables,handler}=fixture();
  const {POST}=handler("applications","POST",["supabase/functions/_shared/job-freshness.ts","lib/applicationOffer.ts"]);
  const inbox=handler("recruiter/applications","GET");
  const decision=handler("recruiter/applications/[id]","PATCH");
  db.rpc=(name,args)=>({single:async()=>{
    assert.equal(name,"create_application_with_quota");
    const row=args.p_application;
    assert.equal(args.p_user_id,talent.id);
    assert.equal(row.userId,talent.id);
    // jsonb_populate_record(null::"Application", ...) does not apply DEFAULT false.
    if(row.officialListingConsent==null)return {error:{code:"23502",message:"officialListingConsent"}};
    tables.Application.push(row);
    return {data:row};
  }});
  for(const source of ["discovery","recruiter"]){
    const job={id:crypto.randomUUID(),recruiterUserId:recruiter.id,title:"QA",status:"published",
      applicationReady:true,isActive:true,createdAt:new Date().toISOString()};
    tables[source==="discovery"?"Job":"RecruiterJob"].push(job);
    const response=await POST(request(talent,{source,jobId:job.id,officialListingConsent:true}));
    assert.equal(response.status,200);
    const {application}=await response.json();
    assert.equal(application.officialListingConsent,false);
    assert.equal(application.status,"USER_REVIEW");
    assert.equal(application[source==="discovery"?"jobId":"recruiterJobId"],job.id);
    assert.equal(application.submittedAt,null);
  }
  const overview=handler("applications","GET");
  const measure=async()=> (await overview.GET(request(talent))).json();
  const drafts=await measure();
  assert.equal(drafts.applications.length,2);
  assert.equal(drafts.counters.envoyees,0);
  const draft=tables.Application[1];
  for(const status of ["DISCOVERED","PREPARED","USER_REVIEW","SUBMITTING"]){
    draft.status=status;
    assert.deepEqual(await (await inbox.GET(request(recruiter))).json(),{applications:[]});
    assert.equal((await decision.PATCH(request(recruiter,{status:"REJECTED"}),context(draft.id))).status,404);
    assert.equal(draft.status,status);
    assert.equal((await measure()).counters.envoyees,0);
  }
  draft.status="SUBMITTED";draft.submittedAt=new Date().toISOString();
  assert.equal((await measure()).counters.envoyees,1);
});

test("R02 Android draft, owner publication, detail view, direct CV, scoped receipt, inbox and closure",async()=>{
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
  // The original owner keeps the receipt, a first application cannot enter after closure.
  const second=user("TALENT");
  tables.User.push({...second,cvOriginalStoragePath:second.authUserId+"/"+crypto.randomUUID()+".pdf",cvOriginalUploadedAt:version});
  assert.equal((await action(second,"apply",{revision,version,consent:true})).status,410);
  assert.equal(tables.Application.length,1);
  tables.jobly_direct_receipts[0].candidate_account=other.id;
  assert.equal((await doc(recruiter)).status,404);
  const wrong=await action(talent,"prepare");
  assert.equal(wrong.status,409);
  assert.equal((await wrong.json()).state,"EXISTING");
});

test("R06 order, merchant rotation, receipt ownership, activation and cancellation stay linked",async()=>{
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
  const initialDate=tables.Payment[0].createdAt;
  tables.Payment[0].createdAt=new Date(Date.now()-86400000).toISOString();
  const overdue=await snapshot();
  assert.equal(overdue.payment.id,order.payment.id);
  assert.equal(overdue.payment.status,"PENDING");
  assert.equal(overdue.checkout,null);
  assert.equal((await create()).status,409);
  assert.equal(tables.Payment.length,1);
  tables.Payment[0].createdAt=initialDate;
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
  assert.equal((await cancel()).status,200);
  assert.equal(plan.status,"CANCELED");
  assert.equal((await snapshot()).subscription.plan,"FREE");
});
