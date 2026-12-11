import assert from "node:assert/strict";
import {readFile,mkdir,writeFile} from "node:fs/promises";
const base="http://127.0.0.1:3217";
assert.equal(process.env.E2E_BASE_URL,base);
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,"http://127.0.0.1:54399");
assert.ok(!process.env.SUPABASE_SECRET_KEY&&!process.env.SUPABASE_SERVICE_ROLE_KEY&&!process.env.VERCEL_TOKEN);
const registry=JSON.parse(await readFile("docs/design/native-route-register-20261210.json","utf8"));
const routes=registry.pages.filter(x=>x.bulk==="B6");
assert.equal(routes.length,33);
const report=[];
async function check(id,run){try{const status=await run();report.push({id,status,result:"PASS"});}catch(error){report.push({id,result:"FAIL",reason:error instanceof Error?error.name:"UnknownError"});}console.log("B6_ISOLATED "+JSON.stringify(report.at(-1)));}
const fixture="00000000-0000-4000-8000-000000000001";
for(const row of routes){
 const route=row.route.replace(/\[[^\]]+\]/g,fixture);
 await check("page "+row.route,async()=>{const r=await fetch(base+route,{redirect:"manual",signal:AbortSignal.timeout(20000)});assert.ok([200,307,308].includes(r.status));if(r.status!==200){const target=new URL(r.headers.get("location"),base);assert.equal(target.origin,base);}else assert.match(r.headers.get("content-type")||"",/text\/html/);await r.body?.cancel();return r.status;});
}
for(const [method,route] of [["GET","/api/partner/native-referral"],["GET","/api/partner/native-referral?view=%2Fpartner%2Fkyc"],["GET","/api/partner/profile"],["PUT","/api/partner/profile"],["POST","/api/partner/ba-onboarding"],["GET","/api/institution/overview"],["GET","/api/institution/mobility/dashboard"],["GET","/api/mobility/partner/me"],["GET","/api/mobility/request"],["GET","/api/events/payments/"+fixture+"/manual"],["POST","/api/events/payments/"+fixture+"/manual"]]){
 await check(method+" "+route,async()=>{const r=await fetch(base+route,{method,redirect:"manual",signal:AbortSignal.timeout(20000),...(method==="GET"?{}:{headers:{"Content-Type":"application/json"},body:"{}"})});assert.equal(r.status,401);assert.match(r.headers.get("content-type")||"",/application\/json/);await r.body?.cancel();return r.status;});
}
// Global page availability, separate from the original B6 controls.
const b6Checks=report.splice(0);
const remaining=registry.pages.filter(x=>x.bulk!=="B6");
assert.equal(registry.pages.length,117);
assert.equal(remaining.length,84);
assert.equal(new Set(registry.pages.map(x=>x.route)).size,117);
for(let i=0;i<remaining.length;i+=4){
 await Promise.all(remaining.slice(i,i+4).map(row=>check("page "+row.route,async()=>{
  const route=row.route.replace(/\[[^\]]+\]/g,fixture);
  assert.ok(route.startsWith("/")&&!route.startsWith("//"));
  const r=await fetch(base+route,{redirect:"manual",signal:AbortSignal.timeout(20000)});
  try {
   if(row.route==="/public/recruitment-listing/[token]"){assert.equal(r.status,404,"Unknown public listing token must be refused");assert.match(r.headers.get("content-type")||"",/text\/html/);return r.status;}
   assert.ok([200,302,303,307,308].includes(r.status),row.route+" HTTP "+r.status);
   if(r.status!==200){const location=r.headers.get("location");assert.ok(location);assert.equal(new URL(location,base).origin,base);}
   else assert.match(r.headers.get("content-type")||"",/text\/html/);
   return r.status;
  } finally {await r.body?.cancel();}
 })));
}
const globalChecks=report.splice(0);
report.push(...b6Checks);
await mkdir("artifacts/e2e",{recursive:true});
await writeFile("artifacts/e2e/b6-isolated-http.json",JSON.stringify({sha:process.env.GITHUB_SHA||"local",environment:"CI_ISOLATED_NO_BACKEND",routes:33,checks:report,globalRoutes:117,additionalPageChecks:globalChecks,scope:"anonymous page availability and B6 private API rejection only"},null,2));
assert.equal(report.filter(x=>x.result==="FAIL").length,0);
assert.equal(globalChecks.filter(x=>x.result==="FAIL").length,0);
