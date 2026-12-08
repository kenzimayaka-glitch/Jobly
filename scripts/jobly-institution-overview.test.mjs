import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import ts from "typescript";
import {selectInstitutionScope} from "../lib/institution-scope.ts";
import {getUserMobilityInstitutionIds} from "../lib/mobilityAccess.ts";
const source=readFileSync(new URL("../app/api/institution/overview/route.ts",import.meta.url),"utf8");
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const institution=(id,active=true)=>({id,name:"Institution "+id,active,city:null,type:null});
function fixture({signedIn=true,member=true,active=true,requested=null,fail=false,enabled=true,empty=false}={}){
 const calls=[];
 const tables={User:[{id:"actor"}],InstitutionMember:member?[{institutionId:"a",role:"INSTITUTION_ADMIN",active:true},{institutionId:"b",role:"VIEWER",active:true},{institutionId:"c",role:"INSTITUTION_ADMIN",active:false}]:[],Institution:[institution("a",active),institution("b"),institution("c")],Profile:empty?[]:[{id:"p1",userId:"u1",institutionId:"a"},{id:"p2",userId:"u2",institutionId:"b"}],Application:[{id:"app-a",userId:"u1",createdAt:new Date().toISOString()},{id:"app-b",userId:"u2",createdAt:new Date().toISOString()}],CareerJourney:[{id:"journey-a",userId:"u1"},{id:"journey-b",userId:"u2"}],MobilityProgram:[{id:"program-a",institutionId:"a"},{id:"program-b",institutionId:"b"}],InstitutionCommunication:[{id:"comm-a",institutionId:"a"}]};
 const db={from(name){calls.push(name);let rows=tables[name]||[],countMode=false,error=fail&&name==="Application"?{message:"fixture unavailable"}:null;
  const chain={select(_fields,opts){countMode=!!opts?.head;return chain},eq(key,value){if(!(name==="User"&&key==="authUserId")&&!(name==="InstitutionMember"&&key==="userId"))rows=rows.filter(x=>x[key]===value);return chain},in(key,values){rows=rows.filter(x=>values.includes(x[key]));return chain},order(){return chain},limit(n){rows=rows.slice(0,n);return chain},range(a,b){rows=rows.slice(a,b+1);return chain},gte(key,value){rows=rows.filter(x=>x[key]>=value);return chain},lte(key,value){rows=rows.filter(x=>x[key]<=value);return chain},lt(key,value){rows=rows.filter(x=>x[key]<value);return chain},maybeSingle(){return Promise.resolve({data:rows[0]||null,error})},then(resolve,reject){return Promise.resolve({data:countMode?null:rows,count:countMode?rows.length:null,error}).then(resolve,reject)}};return chain}};
 const module={exports:{}};
 runInNewContext(compiled,{module,exports:module.exports,Date,Set,Math,require(name){
  if(name==="next/server")return {NextResponse:Response};
  if(name==="@/lib/server-auth")return {adminClient:()=>db,getAuthUser:async()=>signedIn?{id:"native"}:null};
  if(name==="@/lib/mobilityAccess")return {getUserMobilityInstitutionIds};
  if(name==="@/lib/institution-scope")return {selectInstitutionScope};
  if(name==="@/lib/identity-v2")return {JOBLY_IDENTITY_V2:enabled};
  if(name==="@/lib/managed-activation-policy")return {MANAGED_ACTIVATION_ENABLED:false};
  throw Error("Unexpected import "+name);
 }});
 return {calls,run:()=>module.exports.GET({nextUrl:new URL("https://jobly.test/api/institution/overview"+(requested?"?institutionId="+requested:""))})};
}
test("actual overview route denies anonymous, non-member, inactive and cross-institution access",async()=>{
 for(const [opts,status] of [[{signedIn:false},401],[{member:false},403],[{active:false},403],[{requested:"b"},403],[{requested:"c"},403],[{enabled:false},404]]){
  const f=fixture(opts),r=await f.run();assert.equal(r.status,status);assert.ok(!f.calls.includes("Profile"));assert.match(r.headers.get("Cache-Control"),/no-store/);
 }
});
test("actual overview route counts only authorized institution; no user identifiers returned",async()=>{
 const f=fixture(),r=await f.run();assert.equal(r.status,200);const data=await r.json();
 assert.equal(data.institution.id,"a");assert.deepEqual(data.institutions.map(i=>i.id),["a"]);
 assert.deepEqual(data.kpis,{beneficiaries:1,applications:1,journeys:1,programs:1,communications:1});
 assert.equal(data.performance.previousApplications,0);assert.equal(data.performance.evolutionPercent,null);
 assert.ok(data.unavailable.includes("reports"));assert.doesNotMatch(JSON.stringify(data),/app-b|u1|u2|journey-b/);
});
test("empty scoped cohort is real zero; query failure is not zero",async()=>{
 const empty=await fixture({empty:true}).run();assert.equal(empty.status,200);assert.equal((await empty.json()).kpis.applications,0);
 const error=await fixture({fail:true}).run();assert.equal(error.status,503);assert.ok(!("kpis" in await error.json()));
});
