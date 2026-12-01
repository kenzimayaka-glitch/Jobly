// Existing route handlers executed against explicit isolated dependency doubles.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import crypto from "node:crypto";
import ts from "typescript";
function load(path,imports,env={}){
 const src=readFileSync(new URL("../"+path,import.meta.url),"utf8");
 const out=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const module={exports:{}};
 runInNewContext(out,{module,exports:module.exports,process:{env},Date,Intl,Buffer,Error,require(name){
  if(name==="next/server")return {NextResponse:Response};
  if(name==="node:crypto")return {...crypto,default:crypto};
  for(const [suffix,value] of Object.entries(imports))if(name.endsWith(suffix))return value;
  throw Error("Unexpected import "+name);
 }});
 return module.exports;
}
const request=(method="GET",body,token)=>new Request("https://jobly.test/",{method,headers:token?{authorization:"Bearer "+token}:{},body:body===undefined?undefined:JSON.stringify(body)});
test("admin device provision revoke and role barriers at actual handlers",async()=>{
 let actor={id:"synthetic-owner",role:"ADMIN"},active=true,auth={id:"synthetic-auth"},device=null,logs=[];
 const db={from(table){
  let op="select",payload,filters={};
  const q={select(){return q},eq(k,v){filters[k]=v;return q},order(){return q},limit(){return q},insert(x){op="insert";payload=x;return q},update(x){op="update";payload=x;return q},single(){return execute()},maybeSingle(){return execute()},then(ok,bad){return Promise.resolve(execute()).then(ok,bad)}};
  function execute(){
   if(table==="AdminIdentity"){assert.equal(filters.authUserId,auth.id);assert.equal(filters.ownerUserId,actor.id);return {data:{active},error:null};}
   if(table==="PaymentSmsProviderConfig"){assert.equal(filters.provider,"SMS_MTN");return {data:{merchantAccount:"237600000002",isActive:true},error:null};}
   if(table==="CEOAuditLog"){logs.push(payload);return {error:null};}
   assert.equal(table,"PaymentSmsDevice");
   if(op==="insert"){device={id:"synthetic-device",...payload};const {tokenHash,...safe}=device;return {data:safe,error:null};}
   if(op==="update"){assert.equal(filters.id,device.id);if(device.status!==filters.status)return {data:null,error:null};Object.assign(device,payload);const {tokenHash,...safe}=device;return {data:safe,error:null};}
   const {tokenHash,...safe}=device||{};return {data:device?.status==="ACTIVE"?[safe]:[],error:null};
  }return q;
 }};
 const deps={"/server-auth":{getAuthUser:async()=>auth,adminClient:()=>db,ensureUser:async()=>actor}};
 const handler=load("app/api/payments/sms/devices/route.ts",deps),revoke=load("app/api/payments/sms/devices/[id]/route.ts",deps);
 const body={provider:"SMS_MTN",merchantAccount:"237600000002",senderIds:["MTN"],label:"Synthetic"};
 actor.role="TALENT";assert.equal((await handler.POST(request("POST",body))).status,403);assert.equal(device,null);
 actor.role="ADMIN";active=false;assert.equal((await handler.POST(request("POST",body))).status,403);
 active=true;assert.equal((await handler.POST(request("POST",{...body,merchantAccount:"237600000003"}))).status,409);
 let res=await handler.POST(request("POST",body));assert.equal(res.status,201);let json=await res.json();assert.ok(json.deviceToken);assert.equal(device.tokenHash,crypto.createHash("sha256").update(json.deviceToken).digest("hex"));assert.equal(json.device.tokenHash,undefined);
 res=await handler.GET(request());assert.equal(res.status,200);assert.equal((await res.json()).devices[0].tokenHash,undefined);
 res=await revoke.DELETE(request("DELETE"),{params:Promise.resolve({id:device.id})});assert.equal(res.status,200);assert.equal(device.status,"REVOKED");assert.equal(logs.length,2);
 assert.equal((await revoke.DELETE(request("DELETE"),{params:Promise.resolve({id:device.id})})).status,404);
});
test("refund API maps transaction result and refuses errors",async()=>{
 let role="TALENT",auth={id:"auth"},calls=0,result={data:{payment:{id:"p",status:"REFUNDED"},idempotent:false},error:null};
 const handler=load("app/api/payments/[id]/refund/route.ts",{"/server-auth":{getAuthUser:async()=>auth,ensureUser:async()=>({role}),adminClient:()=>({rpc:async(name,args)=>{calls++;assert.equal(name,"jobly_record_refund");assert.equal(args.p_payment_id,"p");return result;}})}});
 const send=()=>handler.POST(request("POST"),{params:Promise.resolve({id:"p"})});
 assert.equal((await send()).status,403);assert.equal(calls,0);auth=null;assert.equal((await send()).status,401);auth={id:"auth"};role="FINANCE";
 assert.equal((await send()).status,200);
 for(const [code,status] of [["P0002",404],["22023",422],["23514",409],["XX000",500]]){result={error:{code},data:null};assert.equal((await send()).status,status);}
 result={data:{payment:{status:"SUCCESSFUL"}},error:null};assert.equal((await send()).status,500);
});
test("cron batch denies unauthorized and continues after individual failure",async()=>{
 const calls=[];const mod=load("app/api/cron/jia-watch/route.ts",{"/watchPersistence":{listDueWatchSubscriptions:async()=>[{id:"a"},{id:"b"},{id:"c"}],runPersistentWatch:async(s)=>{calls.push(s.id);if(s.id==="b")throw Error("synthetic unavailable");return {skipped:s.id==="c"};}}},{CRON_SECRET:"synthetic-only"});
 assert.equal((await mod.GET(request())).status,401);assert.equal(calls.length,0);
 const res=await mod.GET(request("GET",undefined,"synthetic-only"));const json=await res.json();assert.equal(json.checked,3);assert.deepEqual(calls,["a","b","c"]);assert.equal(json.results[1].error,"synthetic unavailable");assert.equal(json.results[2].skipped,true);
});
test("public PDF returns valid renderer response and rejects invalid tokens",async()=>{
 let rendered=0;
 const mod=load("app/api/public/recruitment-listing/[token]/pdf/route.ts",{"/publicListing":{loadPublicOfficialListing:async(token)=>{if(token!=="valid-synthetic-token")throw Error("PUBLIC_LISTING_NOT_FOUND");return {versionNumber:1};}},"/officialListing":{renderPdf:async()=>{rendered++;return Buffer.from("%PDF-1.4 synthetic");}}});
 const send=token=>mod.GET(request(),{params:Promise.resolve({token})});
 let res=await send("valid-synthetic-token");assert.equal(res.status,200);assert.equal(res.headers.get("content-type"),"application/pdf");assert.equal(res.headers.get("cache-control"),"private, no-store");assert.match(await res.text(),/^%PDF/);
 for(const token of ["expired","revoked","unknown"])assert.equal((await send(token)).status,404);
 assert.equal(rendered,1);
});
