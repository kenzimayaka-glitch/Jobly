import {readFileSync} from "node:fs";
import {stripTypeScriptTypes} from "node:module";
import assert from "node:assert/strict";
import test from "node:test";

const route=readFileSync("app/api/recruiter/jobs/route.ts","utf8");
const code=stripTypeScriptTypes(route.slice(route.indexOf("async function authorizeRecruiterWorkspace")))
  .replaceAll("export async function","async function");
const origin={VERCEL_ENV:"production",JOBLY_NATIVE_OFFERS_ENABLED:"true",NEXT_PUBLIC_SUPABASE_URL:"https://mpoyaegtwtmhookdzqdy.supabase.co"};
async function create(body,env=origin,role="RECRUITER",allowed=true) {
  const stored=[];
  const db={from(name){assert.equal(name,"RecruiterJob");return {
    insert(row){stored.push(row);return this},select(){return this},single(){return {data:stored[0]}}
  }}};
  const bindings={adminClient:()=>db,ensureUser:()=>({id:"owner",role}),cleanStrings:()=>[],
    getAuthUser:()=>({id:"authenticated"}),normalizeRecruiterMarket:()=>({countryCode:"CM"}),
    enforceRecruiterMarketEntitlement:()=>({ok:allowed}),newId:()=>"offer",NextResponse:Response,process:{env}};
  const run=Function(...Object.keys(bindings),code+";return POST")(...Object.values(bindings));
  const res=await run({json:async()=>({companyName:"Example",title:"QA",description:"Test",...body})});
  return {stored,status:res.status};
}
const choice={joblyCvOnly:true};
test("Explicit CV-only draft is bound to the recruiter and remains unpublished",async()=>{
 const {stored,status}=await create({...choice,recruiterUserId:"other"});
 assert.equal(status,201);
 assert.equal(stored.length,1);
 assert.equal(stored[0].recruiterUserId,"owner");
 assert.equal(stored[0].status,"draft");
 assert.equal(stored[0].applicationReady,true);
 assert.deepEqual(stored[0].applicationProfile,{channel:"JOBLY",adapterKey:"JOBLY_ATS_CV_ONLY"});
});
test("Classic offers preserve existing defaults",async()=>{
 for(const data of [{},{joblyCvOnly:false}]) {
   const {stored,status}=await create(data,{});
   assert.equal(status,201);
   assert.equal("applicationProfile" in stored[0],false);
   assert.equal("applicationReady" in stored[0],false);
 }
});
for(const [name,body,env,role,allowed,expected] of [
 ["non boolean",{joblyCvOnly:"true"},origin,"RECRUITER",true,400],
 ["mixed external",{...choice,applyUrl:"https://invalid.test"},origin,"RECRUITER",true,400],
 ["override",{...choice,applicationProfile:{letter:true}},origin,"RECRUITER",true,400],
 ["disabled",choice,{}, "RECRUITER",true,503],
 ["wrong production project",choice,{...origin,NEXT_PUBLIC_SUPABASE_URL:"https://invalid.test"},"RECRUITER",true,503],
 ["wrong role",choice,origin,"ADMIN",true,403],
 ["entitlement refused",{...choice,status:"published"},origin,"RECRUITER",false,403]
])test("No insertion when "+name,async()=>assert.deepEqual(await create(body,env,role,allowed),{stored:[],status:expected}));
