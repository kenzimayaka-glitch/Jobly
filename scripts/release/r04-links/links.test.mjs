import assert from "node:assert/strict";
import { before, test } from "node:test";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { compileFunction } from "node:vm";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import ts from "typescript";
import { createClient } from "@supabase/supabase-js";

const require = createRequire(import.meta.url);
const next = require("next/server");
const root = process.cwd();
import {createHash} from "node:crypto";
let rpcCount=0;
async function localRest(input, init) {
  const req = new Request(input, init);
  const url = new URL(req.url);
  assert.equal(url.origin, "http://gateway.invalid");
  assert.ok(url.pathname.startsWith("/rest/v1/"));
  const path = url.pathname.slice("/rest/v1".length);
  if(path==="/rpc/reserve_ai_credit") rpcCount++;
  const headers = new Headers(req.headers);
  headers.delete("authorization");
  headers.delete("apikey");
  return fetch("http://rest:3000" + path + url.search, {
    method: req.method, headers, body: req.body ? await req.arrayBuffer() : undefined,
    redirect: "error", signal: AbortSignal.timeout(10000),
  });
}
const db = createClient("http://gateway.invalid", "fixture", {
  global: { fetch: localRest },
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
async function query(promise) {
  const { data, error } = await promise;
  if (error) throw new Error("Isolated SQL query failed " + error.code);
  return data;
}

const adapters=new Map([[resolve("lib/server-auth.ts"),{adminClient:()=>db}]]);
function moduleFor(name, parent = root) {
  if(name.startsWith("@/"))return moduleFor(name.slice(2),root);
  if(["pdfkit","exceljs","qrcode","sharp"].includes(name))return require(name);
  if (name === "next/server") return next;
  if (name === "node:crypto") return require(name);
  const path = resolve(parent, name.replace(/\.ts$/, "") + ".ts");
  if (adapters.has(path)) return adapters.get(path);
  assert.ok(path.startsWith(root + "/lib/") || path.startsWith(root + "/app/api/"));
  const output = ts.transpileModule(readFileSync(path, "utf8"), {
    fileName: path, compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
    },
  });
  const exported = {};
  adapters.set(path, exported);
  compileFunction(output.outputText, ["exports", "require", "process", "fetch"], { filename: path })(
    exported, id => moduleFor(id, dirname(path)), process,
    ()=>{throw Error("No external transport")},
  );
  return exported;
}

before(async () => {
  for (let attempt = 0; attempt < 60; attempt++) {
    const probe = await db.from("Profile").select("userId").limit(1);
    if (!probe.error) break;
    if (attempt === 59) throw Error("PostgREST not ready");
    await pause(500);
  }

});

const url="https://jobly-c0651.vercel.app";
const later="2099-01-01T00:00:00Z",past="2001-01-01T00:00:00Z";
const id="11111111-1111-4111-8111-111111111111";
async function read(path,value,status,key="token"){
  const route=moduleFor("app/api/"+path+"/["+key+"]/route");
  const response=await route.GET(new next.NextRequest(url+"/api/"+path+"/"+value),{params:Promise.resolve({[key]:value})});
  assert.equal(response.status,status);
  const body=await response.json();
  assert.doesNotMatch(JSON.stringify(body),/PRIVATE_FIELD|OTHER_PROFILE/);
  if(status!==200)assert.deepEqual(Object.keys(body),["message"]);
  if(["public/recruitment-listing","pass"].includes(path)||path==="shared/analytics"&&status===200){
    assert.match(response.headers.get("cache-control"),/no-store/);
    assert.equal(response.headers.get("referrer-policy"),"no-referrer");
  }
  return body;
}
test("J094 same host, published stage, consent, withdrawal, erratum, expiry and revocation",async()=>{
  const path="public/recruitment-listing",token="A".repeat(44);
  const publicUrl=url+"/"+path+"/"+token;
  const checksum=createHash("sha256").update(JSON.stringify({defaultText:"Propulsé par Jobly",publicUrl,qrPayload:publicUrl,logoKey:"jobly"})).digest("hex");
  await query(db.from("RecruitmentListingImmutableBlock").insert({versionId:id,checksum}));
  delete process.env.JOBLY_PUBLIC_URL;
  process.env.NEXT_PUBLIC_JOBLY_PUBLIC_URL=url;
  await read(path,token,404);
  console.log("Mismatched reader origin refused an otherwise valid listing");
  process.env.JOBLY_PUBLIC_URL=url;
  const data=await read(path,token,200);
  assert.equal(data.version,2);
  assert.deepEqual(data.posts[0].entries.sort(),["Alias QA","JOB-22222222"]);
  assert.deepEqual(data.errata,[{number:1,summary:"Date",details:"2027-02-01"}]);
  assert.doesNotMatch(JSON.stringify(data),/Hidden|Visible|WITHDRAWN|CONFIDENTIAL|officialListingConsent|role-11111111/);
  await query(db.from("Application").update({officialListingConsent:false}).eq("userId","a"));
  assert.deepEqual((await read(path,token,200)).posts[0].entries.sort(),["JOB-11111111","JOB-22222222"]);
  for (const patch of [{expiresAt:past},{expiresAt:later,revokedAt:past}]){
    await query(db.from("RecruitmentListingPublicLink").update(patch).eq("versionId",id));
    await read(path,token,404);
  }
});
test("J056 J099 scoped CV and discoverable candidates only, no view for expired/revoked links",async()=>{
  const token="B".repeat(44);
  const cv=await read("cv-share",token,200);
  assert.equal(cv.user.firstName,"Owner");
  assert.deepEqual(cv.skills.map(x=>x.name),["Design"]);
  const discovered=await read("recruiter/discover",token,200);
  assert.deepEqual(discovered.talents.map(x=>x.id),["c"]);
  await query(db.from("Profile").update({publicDiscoverable:false}).eq("userId","c"));
  assert.deepEqual((await read("recruiter/discover",token,200)).talents,[]);
  for (const patch of [{expiresAt:past},{expiresAt:later,revokedAt:past}]){
    await query(db.from("CVShare").update(patch).eq("id","s"));
    for(const path of ["cv-share","recruiter/discover"])await read(path,token,404);
  }
  assert.equal((await query(db.from("CVShare").select("viewCount").eq("id","s").single())).viewCount,1);
});
test("J112 exact analytics payload, inaccessible after revocation and expiry",async()=>{
  const token="C".repeat(44),path="shared/analytics";
  await query(db.from("JoblyAnalyticsReport").insert({id:"r",title:"Synthetic",reportType:"QA",fileFormat:"JSON",payload:{count:2},shareTokenHash:createHash("sha256").update(token).digest("hex"),shareExpiresAt:later}));
  const report=await read(path,token,200);
  assert.deepEqual(report.payload,{count:2});
  assert.equal(Object.hasOwn(report,"shareTokenHash"),false);
  for(const patch of [{shareExpiresAt:past},{shareExpiresAt:later,shareTokenHash:null}]){
    await query(db.from("JoblyAnalyticsReport").update(patch).eq("id","r"));
    await read(path,token,404);
  }
});
test("J093 funded pass, unverified funding and no uses left",async()=>{
  const code="JOBLY-MOB-"+"1".repeat(32);
  assert.deepEqual(await read("pass",code,200,"code"),{pass:{passCode:code,passUsages:3,status:"VALID"}});
  for(const patch of [{status:"PENDING_VERIFICATION"},{status:"EXECUTED",amount:59999},{amount:60000,evidenceUrl:null}]){
    await query(db.from("MobilityFundingTransaction").update(patch).eq("allocationId",4));
    await read("pass",code,404,"code");
  }
  await query(db.from("MobilityFundingTransaction").update({evidenceUrl:"https://example.invalid/evidence"}).eq("allocationId",4));
  await read("pass",code,200,"code");
  await query(db.from("MobilityPass").update({passUsages:0}).eq("passCode",code));
  await read("pass",code,404,"code");
});
