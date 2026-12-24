// Negative probes only. No OTP request, credential, write to a user record or delivery.
import assert from "node:assert/strict";
import test from "node:test";
const signup="auth/android-signup";
const probes=[
  [signup,{},400],
  [signup,{action:"start",email:"invalid"},400],
  [signup,{action:"confirm",email:"qa-jobly@example.invalid",code:"1"},400],
  [signup,null,415],
  ["auth/identity-status","GET",401],
  ["auth/complete-signup",{},401],
  ["auth/username/check?username=JB-TEST","GET",401],
  ["notifications/device",{},401],
  ["cron/jobly-notifications","GET",401],
];
for(const [index,[path,body,status]] of probes.entries()){
  test((index+1)+" /api/"+path+" expects "+status,async()=>{
    const response=await fetch("https://jobly-c0651.vercel.app/api/"+path,{
      method:body==="GET"?"GET":"POST",
      ...(body&&body!=="GET"?{headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{}),
      signal:AbortSignal.timeout(25000),redirect:"error"
    });
    await response.body?.cancel();
    assert.equal(response.status,status);
    assert.match(response.headers.get("cache-control")||"",/\bno-store\b/i);
  });
}
