import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source=readFileSync("app/api/recruitment360/applications/route.ts","utf8");
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;

function fixture({roles=[{userId:"u1",recruitmentId:"r1",role:"HR"}],auth=true,failRoles=false}={}){
 const calls=[],rows={
  RecruitmentRole:roles,
  Recruitment360:[{id:"r1",recruiterJobId:"j1"},{id:"r2",recruiterJobId:"j2"}],
  Application:[{id:"a1",recruiterJobId:"j1",userId:"candidate1"},{id:"a2",recruiterJobId:"j2",userId:"candidate2"}],
  RecruitmentApplicationAssessment:[],RecruitmentShortlist:[],RecruitmentApplicationDocument:[]
 };
 const db={from(table){
  calls.push(["from",table]);let filters=[],inserted=null,limit=Infinity,single=false;
  const q={select(){return q},eq(k,v){filters.push(x=>x[k]===v);return q},in(k,v){filters.push(x=>v.includes(x[k]));return q},order(){return q},limit(n){limit=n;return q},maybeSingle(){single=true;return q},single(){single=true;return q},insert(v){inserted=v;calls.push(["insert",table,v]);return q},
   then(resolve,reject){let result;
    if(table==="RecruitmentRole"&&failRoles)result={data:null,error:{message:"fixture error"}};
    else if(inserted)result={data:inserted,error:null};
    else {const data=(rows[table]??[]).filter(x=>filters.every(f=>f(x))).slice(0,limit);result={data:single?data[0]??null:data,error:null}}
    return Promise.resolve(result).then(resolve,reject)}
  };return q;
 },rpc(name,args){calls.push(["rpc",name,args]);return Promise.resolve({data:{ok:true},error:null})}};
 const module={exports:{}};
 const mocks={"next/server":{NextResponse:{json:(body,options={})=>({body,status:options.status??200,headers:options.headers??{}})}},"../../../../lib/server-auth":{adminClient:()=>db,ensureUser:async()=>({id:"u1"}),getAuthUser:async()=>auth?{id:"auth-u1"}:null}};
 vm.runInNewContext(compiled,{exports:module.exports,require:id=>{if(!(id in mocks))throw Error("unexpected dependency "+id);return mocks[id]},URL,Set,Map,Error,Boolean,String});
 return {api:module.exports,calls};
}
const getReq=(rid)=>({url:"https://fixture.invalid/api/recruitment360/applications"+(rid===undefined?"":"?recruitmentId="+rid)});
const postReq=(id)=>({json:async()=>({action:"document",applicationId:id,kind:"CV",url:"https://fixture.invalid/cv"})});
test("anonymous requests never reach the service role database",async()=>{const f=fixture({auth:false});assert.equal((await f.api.GET(getReq("r1"))).status,401);assert.equal((await f.api.POST(postReq("a1"))).status,401);assert.equal(f.calls.length,0)});
test("authorized explicit scope returns only the authorized application",async()=>{const f=fixture();const r=await f.api.GET(getReq("r1"));assert.equal(r.status,200);assert.equal(r.body.applications.length,1);assert.equal(r.body.applications[0].id,"a1");assert.equal(r.headers["Cache-Control"],"private, no-store")});
test("foreign recruitment id is denied before loading applications",async()=>{const f=fixture();assert.equal((await f.api.GET(getReq("r2"))).status,403);assert.ok(!f.calls.some(c=>c[1]==="Application"))});
test("no role gives empty list and rejects a forged filter",async()=>{const f=fixture({roles:[]});assert.equal((await f.api.GET(getReq())).body.applications.length,0);assert.equal((await f.api.GET(getReq("r1"))).status,403)});
test("role lookup errors fail closed",async()=>{const f=fixture({failRoles:true});assert.equal((await f.api.GET(getReq("r1"))).status,500);assert.ok(!f.calls.some(c=>c[1]==="Application"))});
test("document insert denied for foreign application",async()=>{const f=fixture();assert.equal((await f.api.POST(postReq("a2"))).status,403);assert.ok(!f.calls.some(c=>c[0]==="insert"))});
test("document insert denied for jury read-only role",async()=>{const f=fixture({roles:[{userId:"u1",recruitmentId:"r1",role:"JURY"}]});assert.equal((await f.api.POST(postReq("a1"))).status,403);assert.ok(!f.calls.some(c=>c[0]==="insert"))});
test("authorized document route preserves existing write contract",async()=>{const f=fixture();assert.equal((await f.api.POST(postReq("a1"))).status,201);assert.equal(f.calls.filter(c=>c[0]==="insert").length,1)});
