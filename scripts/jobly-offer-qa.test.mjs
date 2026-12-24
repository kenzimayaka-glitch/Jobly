import {stripTypeScriptTypes} from "node:module";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
const source=readFileSync("app/api/jobs/[id]/route.ts","utf8");
const handler=stripTypeScriptTypes(source.slice(source.indexOf("export async function POST"))).replace("export ","");
const mock=(options={})=>{
 const owner="actor", path=owner+"/00000000-0000-0000-0000-000000000000.pdf";
 const rows={User:{id:"user",role:"TALENT",cvOriginalStoragePath:path,cvOriginalUploadedAt:"v1",cvOriginalFileName:"doc.pdf"},
 RecruiterJob:{id:"job",status:"published",updatedAt:"rev",recruiterUserId:"employer",applicationReady:true,applicationProfile:{channel:"JOBLY",adapterKey:"JOBLY_ATS_CV_ONLY"}}};
 Object.assign(rows.RecruiterJob,options.job);
 Object.assign(rows.User,options.user);
 if(options.existing)rows.Application={id:"ref",submittedAt:"date"};
 if(options.receipt)rows.jobly_direct_receipts={sent_at:"date"};
 const calls=[];
 const db={from(name){return {select(){return this},eq(){return this},single(){return {data:rows[name]}},maybeSingle(){return this.single()}}},
 storage:{getBucket:()=>({data:{public:false}}),from:()=>({download:()=>({data:new Blob(["%PDF-1.5"])})})},
 rpc(name,args){calls.push(args);return options.failure?{error:{message:options.failure}}:{data:{state:args.operation==="apply"?"RECEIVED":"RECORDED"}}}};
 const context={adminClient:()=>db,NextResponse:Response,getAuthUser:()=>({id:owner}),newId:()=>"ref",getActivePlanCode:()=>"FREE",getEntitlements:()=>({applicationsPerWeek:2}),isTestUnlimited:()=>false,enforceApiRateLimit:()=>null,resolveEffectivePublicationDate:()=>({visible:true}),process:{env:{JOBLY_ANDROID_OFFER_QA:"enabled",NEXT_PUBLIC_SUPABASE_URL:"https://ofqqrryamslxoqkklraw.supabase.co",...options.env}}};
 const run=Function(...Object.keys(context),handler+";return POST")(...Object.values(context));
 return async(body={})=>{
 const result=await run({json:async()=>({source:"recruiter",action:"apply",owner,consent:true,revision:"rev",version:"v1",...body})},{params:{id:"job"}});
 return [(await result.json()).state,calls.length];
 };
};
for(const [name,options,body,state,count=0] of [
 ["prepare without sending",{},{action:"prepare"},"READY"],
 ["qualified render",{},{action:"render",rendered:true},"RECORDED",1],
 ["no impression",{},{action:"render"},"STALE"],
 ["own offer",{job:{recruiterUserId:"user"}},{},"FORBIDDEN"],
 ["external",{},{source:"discovery"},"INVALID"],
 ["changed account",{},{owner:"other"},"SESSION"],
 ["closed",{job:{status:"draft"}},{},"CLOSED"],
 ["required attachment",{job:{applicationProfile:{channel:"JOBLY",adapterKey:"JOBLY_ATS_CV_ONLY",letter:true}}},{},"CLASSIC"],
 ["no cv",{user:{cvOriginalStoragePath:null}},{},"CV_REQUIRED"],
 ["changed CV",{},{version:"old"},"STALE"],
 ["consent",{},{consent:false},"STALE"],
 ["existing draft",{existing:true},{},"EXISTING"],
 ["existing receipt",{existing:true,receipt:true},{},"RECEIVED"],
 ["quota",{failure:"QUOTA_EXCEEDED"},{},"QUOTA",1],
 ["rpc error",{failure:"network"},{},"UNCONFIRMED",1],
 ["only one RPC",{},{}, "RECEIVED",1]
]) test(name,async()=>assert.deepEqual(await mock(options)(body),[state,count]));

test("offer production activation requires both the production project and its own explicit switch",async()=>{
 const env={VERCEL_ENV:"production",NEXT_PUBLIC_SUPABASE_URL:"https://mpoyaegtwtmhookdzqdy.supabase.co"}
 for(const config of [env,{VERCEL_ENV:"production"},{...env,VERCEL_ENV:"preview",JOBLY_NATIVE_OFFERS_ENABLED:"true"},{VERCEL_ENV:"production",JOBLY_NATIVE_OFFERS_ENABLED:"true"}])
  assert.deepEqual(await mock({env:config})(),["DISABLED",0])
 assert.deepEqual(await mock({env:{...env,JOBLY_NATIVE_OFFERS_ENABLED:"true"}})(),["RECEIVED",1])
})
