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

// No credentials, user records, operator SMS, FCM payload or AI provider call.
for(const [path,status,reason] of [
  ["/api/payments/sms/ingest",401,"DEVICE_AUTH_REQUIRED"],
  ["/api/talent/gmail/connect",401],
  ["/api/recruiter/gmail/import",401],
  ["/api/ai/CAREER_COMPANION",401],
  ["/api/auth/profile-photo",401],
  ["/api/cron/jobly-notifications/validate",404],
]){
  test("Unauthenticated POST is refused before changes "+path,async()=>{
    const response=await request(path,{});
    assert.equal(response.status,status);
    if(reason)assert.equal((await response.json()).error,reason);
    else await response.body?.cancel();
    if(path==="/api/talent/gmail/connect" || path==="/api/cron/jobly-notifications/validate")
      assert.match(response.headers.get("cache-control")||"",/no-store/);
  });
}
test("Gmail denial returns to the Jobly site without an OAuth exchange",async()=>{
  const r=await fetch(origin+"/api/talent/gmail/callback?error=access_denied",{redirect:"manual",signal:AbortSignal.timeout(20000)});
  assert.equal(r.status,307);
  assert.equal(r.headers.get("referrer-policy"),"no-referrer");
  assert.match(r.headers.get("cache-control")||"",/no-store/);
  const loc=new URL(r.headers.get("location"));
  assert.equal(loc.origin,origin);
  assert.equal(loc.pathname,"/jobs");
  assert.equal(loc.searchParams.get("reason"),"access_denied");
  assert.equal(loc.searchParams.get("gmail"),"error");
  await r.body?.cancel();
});
