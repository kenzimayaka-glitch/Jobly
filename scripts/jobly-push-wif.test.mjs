import {test} from "node:test";
import assert from "node:assert/strict";
import {POST} from "../app/api/cron/jobly-notifications/validate/route.ts";
import {runPushNotifications} from "../lib/jobly-notification-worker.ts";

// All identity strings below are synthetic, except for the public Vercel IDs
// pinned by the worker. Only Google's real STS service can validate signatures.
const host = "jobly-test-host";
const project = "prj_7B3nK76wDdgQbHK4WFz59DsKKYJQ";
const deployment = "dpl_OnlyAFixture";
const env = {
  VERCEL:"1", VERCEL_ENV:"production", VERCEL_TARGET_ENV:"production",
  VERCEL_PROJECT_ID:project, VERCEL_PROJECT_NAME:"jobly-c0.6.5.1", VERCEL_DEPLOYMENT_ID:deployment,
  JOBLY_FCM_AUTH_MODE:"vercel-wif", JOBLY_FCM_WIF_PROJECT_ID:host,
  JOBLY_FCM_WIF_PROJECT_NUMBER:"123456789123", JOBLY_NOTIFICATIONS_ENABLED:"true",
};
const issuer = "https://oidc.vercel.com/portfolio-5555";
const sts = "https://sts.googleapis.com/v1/token";
const iam = "https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/jobly-fcm-sender@jobly-test-host.iam.gserviceaccount.com:generateAccessToken";
const fcm = "https://fcm.googleapis.com/v1/projects/jobly-276db/messages:send";
const accessType = "urn:ietf:params:oauth:token-type:access_token";
const exchange = {access_token:"fixture-exchange",token_type:"Bearer",issued_token_type:accessType,expires_in:900};
function token(overrides={},alg="RS256") {
  const now = Math.floor(Date.now()/1000);
  const encode = data => Buffer.from(JSON.stringify(data)).toString("base64url");
  return [encode({alg,kid:"fixture"}),encode({
    iss:issuer, aud:"https://vercel.com/portfolio-5555",
    sub:"owner:portfolio-5555:project:jobly-c0.6.5.1:environment:production",
    project_id:project, project:env.VERCEL_PROJECT_NAME, deployment_id:deployment,
    owner_id:"team_YsSebKS6jy4beGaOdVMaKzPO", owner:"portfolio-5555",
    environment:"production", iat:now-15, nbf:now-15, exp:now+900, ...overrides,
  }),"fixture"].join(".");
}

function setup(t, override={}, fault="") {
  const original=process.env;
  process.env={...env,...override};
  t.after(()=>{process.env=original});
  const calls=[], events=[];
  const records={
    JoblyPushDelivery:{lease:"l1"},JoblyNotificationDevice:{fid:"sample-fid"}, UserDeviceSession:{revokedAt:null},
    JoblyNotificationPreference:{settings:{push:true}},
    Notification:{id:"n1",userId:"u1",type:"NEW_APPLICATION",readAt:null,locale:"fr",channels:{push:true},actionPayload:{private:"do-not-forward"}}
  };
  const db={
    rpc(name){events.push(name);return {data:[{fid:"sample-fid",userId:"u1",sessionId:"s1",notificationId:"n1",lease:"l1",attempts:1}]}},
    from(table){return {select(){return this}, eq(){return this}, is(){return this},
      maybeSingle(){return {data:records[table]}},
      update(patch){if(table==="JoblyPushDelivery")events.push(patch.state);return this}
    }}
  };
  t.mock.method(globalThis,"fetch",async(url,opts)=>{
    calls.push({url,opts});
    events.push(url);
    if(url===sts) {
      if(fault==="refused")return Response.json({error_description:"private-provider-error"},{status:403});
      if(fault==="invalid")return Response.json({...exchange,token_type:"wrong"});
      if(fault==="network")throw Error("private-provider-error");
      return Response.json(exchange);
    }
    if(url===iam || url===iam.replace("jobly-test-host", "jobly-276db")) {
      if(fault==="denied")return Response.json({error:"private-provider-error"},{status:403});
      if(fault==="expired")return Response.json({accessToken:"stale",expireTime:"2024-01-01T00:00:00Z"});
      return Response.json({accessToken:"fixture-sender",expireTime:new Date(Date.now()+590_000).toISOString()});
    }
    if(url===fcm && fault==="fcm-denied")return Response.json({error:"private-provider-error"},{status:403});
    if(url===fcm && fault==="foreign")return Response.json({name:"projects/other/messages/test"});
    if(url===fcm)return Response.json({name:"projects/jobly-276db/messages/test"});
    throw Error("Unexpected URL");
  });
  return {db,calls,events};
}

test("R03 WIF exchanges the invocation identity before claiming and sends only a neutral FCM payload",async t=>{
  const {db,calls,events}=setup(t);
  const subject=token();
  const result=await runPushNotifications(db,subject);
  assert.deepEqual(result,{enabled:true,sent:1,failed:0,skipped:0,deferred:0,claimed:1,batches:1,stop:"drained",mayHaveMore:false});
  assert.deepEqual(events,[sts,iam,"jobly_claim_push",fcm,"sent"]);
  for(const {opts} of calls){
    assert.equal(opts.method,"POST");
    assert.equal(opts.redirect,"error");
    assert.equal(opts.cache,"no-store");
    assert.ok(opts.signal instanceof AbortSignal);
  }
  const [a,b,c]=calls.map(x=>x.opts);
  assert.equal(a.headers.Authorization,undefined);
  assert.deepEqual(JSON.parse(a.body),{
    grantType:"urn:ietf:params:oauth:grant-type:token-exchange",
    audience:"//iam.googleapis.com/projects/123456789123/locations/global/workloadIdentityPools/jobly-fcm-prod/providers/vercel-jobly",
    scope:"https://www.googleapis.com/auth/iam", requestedTokenType:accessType,
    subjectTokenType:"urn:ietf:params:oauth:token-type:jwt",subjectToken:subject,
  });
  assert.equal(b.headers.Authorization,"Bearer fixture-exchange");
  assert.deepEqual(JSON.parse(b.body),{scope:["https://www.googleapis.com/auth/firebase.messaging"],lifetime:"600s"});
  assert.equal(c.headers.Authorization,"Bearer fixture-sender");
  const message=JSON.parse(c.body).message;
  assert.equal(message.fid,"sample-fid");
  assert.deepEqual(message.data,{id:"n1",title:"Jobly",body:"Une nouvelle notification vous attend."});
  assert.ok(!c.body.includes("do-not-forward") && !c.body.includes(subject));
  assert.ok(!JSON.stringify(result).includes("fixture-"));
});

test("R03 WIF cannot reuse a token across invocations",async t=>{
  const {db,calls}=setup(t);
  await runPushNotifications(db,token());
  const second=token({unique:"invocation-2"});
  await runPushNotifications(db,second);
  assert.equal(calls.length,6);
  assert.equal(JSON.parse(calls[3].opts.body).subjectToken,second);
});

test("R03 WIF rejects unrelated identities before any network or queue access",async t=>{
  const {db,events}=setup(t);
  const rejected=[
    null,"invalid",token({},"none"),token({iss:"https://oidc.vercel.com"}),token({aud:"other"}),
    token({owner:"other"}),token({owner_id:"another-team"}),token({project:"another-project"}),
    token({project_id:"another-project-id"}),token({deployment_id:"dpl_Other"}),
    token({sub:"owner:portfolio-5555:project:jobly-c0.6.5.1:environment:preview"}),
    token({environment:"development"}),token({environment:"preview"}),token({exp:100}),token({nbf:4_000_000_000})
  ];
  for(const value of rejected)assert.equal((await runPushNotifications(db,value)).enabled,false);
  assert.deepEqual(events,[]);
});

test("R03 WIF rejects disabled, incomplete, conflicting or nonproduction configuration",async t=>{
  const {db,events}=setup(t);
  for(const setting of [
    {VERCEL_ENV:"preview"},{VERCEL_TARGET_ENV:"staging"},{VERCEL_PROJECT_ID:"prj_Another"},
    {VERCEL_DEPLOYMENT_ID:""},{VERCEL_PROJECT_NAME:"jobly-copy"},{VERCEL:"0"},
    {JOBLY_NOTIFICATIONS_ENABLED:"false"},{JOBLY_FCM_WIF_PROJECT_ID:""},
    {JOBLY_FCM_WIF_PROJECT_NUMBER:""},{JOBLY_FCM_WIF_PROJECT_NUMBER:"12/providers/other"},
    {JOBLY_FCM_WIF_PROJECT_ID:"test.invalid/redirect"},{JOBLY_FCM_AUTH_MODE:"disabled"},
    {JOBLY_FCM_AUTH_MODE:""},{JOBLY_FCM_SERVICE_ACCOUNT_JSON:"conflicting-credential"},
  ]){
    process.env={...env,...setting};
    assert.equal((await runPushNotifications(db,token())).enabled,false);
  }
  assert.deepEqual(events,[]);
});

for(const fault of ["refused","invalid","network","denied","expired"]){
  test("R03 WIF never leases work or exposes credentials after authorization error: "+fault,async t=>{
    const {db,events}=setup(t,{},fault);
    await assert.rejects(()=>runPushNotifications(db,token()),{message:"FCM federation unavailable"});
    assert.deepEqual(events,["denied","expired"].includes(fault)?[sts,iam]:[sts]);
  });
}

const validationSecret = "test-only-r03-validation-credential";
const validationEnv = {
  JOBLY_FCM_VALIDATION_STARTED_AT: new Date().toISOString(),
  JOBLY_NOTIFICATIONS_ENABLED: "false",
  JOBLY_FCM_WIF_PROJECT_ID: "jobly-276db",
  JOBLY_FCM_WIF_PROJECT_NUMBER: "158734275847",
  JOBLY_FCM_VALIDATION_SECRET: validationSecret,
};
function validate({secret = validationSecret, subject = token(), query = "", body} = {}) {
  return POST(new Request("https://jobly-c0651.vercel.app/api/cron/jobly-notifications/validate" + query, {
    method: "POST", body, headers: {authorization: "Bearer " + secret, "x-vercel-oidc-token": subject},
  }));
}

test("R03 dry run never enables the queue or accepts a target", async t => {
  const {db,calls,events} = setup(t, validationEnv);
  assert.equal((await runPushNotifications(db, token())).enabled, false);
  assert.deepEqual(events, []);
  const response = await validate();
  assert.equal(response.status, 204);
  assert.equal(await response.text(), "");
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(events, [sts, iam.replace("jobly-test-host", "jobly-276db"), fcm]);
  assert.equal(JSON.parse(calls[0].opts.body).audience,
    "//iam.googleapis.com/projects/158734275847/locations/global/workloadIdentityPools/jobly-fcm-prod/providers/vercel-jobly");
  const {opts} = calls[2];
  assert.equal(opts.method, "POST");
  assert.equal(opts.redirect, "error");
  assert.equal(opts.headers.Authorization, "Bearer fixture-sender");
  const payload = JSON.parse(opts.body);
  assert.match(payload.message.topic, /^jobly-ci-[0-9a-f-]{36}$/);
  assert.deepEqual(payload, {validate_only:true, message:{topic:payload.message.topic, data:{probe:"validation"}}});
});

test("R03 dry run refuses missing gates, foreign identities and caller payloads before Google", async t => {
  const {events} = setup(t, validationEnv);
  assert.equal((await validate({secret:"wrong"})).status, 401);
  assert.equal((await validate({body:"{}"})).status, 400);
  assert.equal((await validate({query:"?topic=other"})).status, 400);
  assert.equal((await validate({subject:token({project:"other"})})).status, 503);
  for (const override of [
    {JOBLY_FCM_VALIDATION_SECRET:""}, {CRON_SECRET:validationSecret},
    {JOBLY_NOTIFICATIONS_CRON_SECRET:validationSecret}, {JOBLY_NOTIFICATIONS_ENABLED:"true"},
    {JOBLY_NOTIFICATIONS_ENABLED:""}, {JOBLY_FCM_WIF_PROJECT_ID:"other-project"},
    {JOBLY_FCM_WIF_PROJECT_NUMBER:"123456789123"}, {JOBLY_FCM_AUTH_MODE:"disabled"},
    {JOBLY_FCM_SERVICE_ACCOUNT_JSON:"ambiguous"}, {VERCEL_ENV:"preview"},
  ]) {
    process.env = {...env, ...validationEnv, ...override};
    assert.ok([404,503].includes((await validate()).status));
  }
  assert.deepEqual(events, []);
});

for (const fault of ["refused","denied","expired","fcm-denied","foreign"]) {
  test("R03 dry run returns no provider data on failure " + fault, async t => {
    setup(t, validationEnv, fault);
    const response = await validate();
    assert.equal(response.status, 503);
    assert.equal(await response.text(), "");
  });
}

test("R03 remains closed outside an explicit one-hour window despite a valid credential", async t => {
  const {events} = setup(t, validationEnv);
  for (const start of [undefined, "", "not-a-date", new Date(Date.now()-3600000).toISOString(),
      new Date(Date.now()+60000).toISOString(), new Date().toISOString().slice(0,-1)]) {
    if (start === undefined) delete process.env.JOBLY_FCM_VALIDATION_STARTED_AT;
    else process.env.JOBLY_FCM_VALIDATION_STARTED_AT = start;
    const response = await validate();
    assert.equal(response.status,404);
    assert.equal(response.headers.get("cache-control"),"no-store");
    assert.equal(await response.text(),"");
  }
  assert.deepEqual(events,[]);
});
