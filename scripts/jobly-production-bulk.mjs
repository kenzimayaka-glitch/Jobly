// Non-mutating boundaries only. No real profile, CV, SMTP request, job, token or debit.
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import "./jobly-production-admission.mjs";
const origin="https://jobly-c0651.vercel.app";
async function request(path,body) {
  return fetch(origin+path,{redirect:"error",signal:AbortSignal.timeout(20000),
    ...(body===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})});
}
test("Vercel serves the Jobly domain and signed-app association",async()=>{
  const root=await request("/");
  assert.equal(root.status,200);
  await root.body?.cancel();
  const links=await request("/.well-known/assetlinks.json");
  assert.equal(links.status,200);
  assert.match(links.headers.get("content-type")||"",/^application\/json/i);
  assert.deepEqual(await links.json(),JSON.parse(readFileSync("public/.well-known/assetlinks.json","utf8")));
});
const probe="/api/jobs/00000000-0000-4000-8000-000000000000";
for(const [action,status,state] of [["invalid",400,"INVALID"],["prepare",401,"SESSION"],["render",401,"SESSION"],["apply",401,"SESSION"],["document",401,"SESSION"]]){
  test("Offer production gate enabled, rejects unauthenticated "+action,async()=>{
    const response=await request(probe,{source:"recruiter",action});
    assert.equal(response.status,status);
    assert.match(response.headers.get("cache-control")||"",/no-store/i);
    assert.equal((await response.json()).state,state);
  });
}
for (const path of ["/api/recruiter/jobs","/api/recruiter/applications?markViewed=0","/api/talent/gmail/connect","/api/talent/gmail/status","/api/jia/health","/api/notifications/preferences"]) {
  test("Private endpoint requires a session "+path,async()=>{
    const r=await request(path);
    await r.body?.cancel();
    assert.equal(r.status,401);
  });
}
