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

for (const method of ["GET","POST","DELETE"]) {
  test("No original CV operation without a session "+method,async()=>{
    const r=await fetch(origin+"/api/talent/cv/original",{method,redirect:"error",signal:AbortSignal.timeout(20000)});
    assert.equal(r.status,401);
    assert.equal((await r.json()).error,"UNAUTHENTICATED");
  });
}
for (const path of ["/legal/privacy","/legal/terms"]) {
  test("Legal document version visible on web and included in Android "+path,async()=>{
    const r=await request(path);
    assert.equal(r.status,200);
    const html=await r.text();
    const source=readFileSync("apps/android/app/src/main/java/com/jobly/android/NativePublicPages.kt","utf8");
    const version=path==="/legal/privacy"?"28 décembre 2026":"11 septembre 2026";
    assert.ok(html.includes(version));
    const begin=source.indexOf('"'+path+'" to NativePublicDocument(');
    assert.ok(begin>=0 && source.slice(begin,begin+240).includes(version));
    // Matching version dates are not legal signoff.
    if(/doivent être ajoutées|seront précisées|doit être relu/.test(html))
      console.log("Open commercial text item",path);
  });
}

test("Native partner referral is private and join retains a test code on the registered host",async()=>{
  const gate=await fetch(origin+"/api/partner/native-referral",{redirect:"error",signal:AbortSignal.timeout(20000)});
  assert.equal(gate.status,401);
  assert.match(gate.headers.get("cache-control")||"",/no-store/);
  await gate.body?.cancel();
  const query="?ref=JOBLY_QA-091";
  const r=await fetch(origin+"/join"+query,{redirect:"manual",signal:AbortSignal.timeout(20000)});
  const dest=new URL(r.headers.get("location"),origin);
  await r.body?.cancel();
  assert.equal(r.status,307);
  assert.equal(dest.href,origin+"/"+query);
  assert.ok(readFileSync("apps/android/app/build.gradle.kts","utf8").includes('.orElse("'+origin+'")'));
  assert.ok(readFileSync("apps/android/app/src/nativeRc/AndroidManifest.xml","utf8").includes('android:path="/join"'));
});
test("The deployed referral page builds shared links for the nativeRc app host",async()=>{
  const page=await request("/partner/referral");
  assert.equal(page.status,200);
  const html=await page.text();
  const paths=[...new Set([...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m=>new URL(m[1].replaceAll("&amp;","&"),origin)).filter(u=>u.origin===origin && u.pathname.startsWith("/_next/static/chunks/") && u.pathname.endsWith(".js")).map(u=>u.pathname+u.search))];
  assert.ok(paths.length>0 && paths.length<100);
  const sources=[];
  for(let start=0;start<paths.length;start+=4) {
    const chunks=await Promise.all(paths.slice(start,start+4).map(async path=>{
      const r=await request(path);
      assert.equal(r.status,200);
      return await r.text();
    }));
    for(const src of chunks) for(const m of src.matchAll(/\/join\?ref=/g)) {
      const fragment=src.slice(Math.max(0,m.index-1200),m.index+1200);
      if(fragment.includes("encodeURIComponent"))sources.push(fragment);
    }
  }
  console.log("Referral templates",sources.length,"with registered origin",sources.filter(src=>src.includes(origin)).length);
  // A configured host can coexist with lib/site.ts's dormant build fallback.
  assert.ok(sources.some(src=>src.includes(origin)),"Missing nativeRc domain in the shared link builder");
});

// All remaining metered operations use the same gateway as CAREER_COMPANION.
// Anonymous input must be denied before profile lookup, a reservation or a model call.
for(const op of ["OFFER_INTELLIGENCE","CV_INTELLIGENCE","MATCHING","APPLICATION_COPILOT","APPLICATION_STRATEGY","LEARNING","INTERVIEW","NOTIFICATION"]){
  test("No unauthenticated AI reservation for "+op,async()=>{
    const r=await request("/api/ai/"+op,{});
    assert.equal(r.status,401);
    assert.match(r.headers.get("content-type")||"",/application\/json/);
    const data=await r.json();
    assert.equal(data.ok,false);
    assert.equal(data.status,401);
    for(const key of ["output","credits","remaining","provider"])assert.equal(Object.hasOwn(data,key),false);
  });
}

// A fresh random reference does not correspond to any issued share.
import { randomBytes } from "node:crypto";
for(const path of ["public/recruitment-listing","cv-share","recruiter/discover","shared/analytics","pass"]){
  test("Unissued public link discloses no record for "+path,async()=>{
    const ref=path==="pass"?"JOBLY-MOB-"+randomBytes(16).toString("hex"):randomBytes(33).toString("base64url");
    const r=await request("/api/"+path+"/"+ref);
    assert.equal(r.status,404);
    const data=await r.json();
    assert.deepEqual(Object.keys(data),["message"]);
    assert.equal(typeof data.message,"string");
    assert.ok(data.message.length>0 && !data.message.includes(ref));
    if (path==="public/recruitment-listing" || path==="pass"){
      assert.match(r.headers.get("cache-control")||"",/no-store/);
      assert.equal(r.headers.get("referrer-policy"),"no-referrer");
    }
  });
}
