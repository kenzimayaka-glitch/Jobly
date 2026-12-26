import test from "node:test";
import assert from "node:assert/strict";
import {generateKeyPairSync} from "node:crypto";
import {runPushNotifications} from "../lib/jobly-notification-worker.ts";
const key=generateKeyPairSync("rsa",{modulusLength:2048}).privateKey.export({format:"pem",type:"pkcs8"});
const credential=JSON.stringify({type:"service_account",project_id:"jobly-276db",client_email:"fixture@jobly-276db.iam.gserviceaccount.com",private_key:key});
for(const [scenario,expected] of [["missing",null],["accepted","sent"],["revoked","skipped"],["opt-out","skipped"],["read","skipped"],["unregistered","failed"],["busy","pending"],["exhausted","failed"]]){
 test("push delivery fixture "+scenario,async t=>{
  const env=process.env;process.env={...env,JOBLY_FCM_SERVICE_ACCOUNT_JSON:scenario==="missing"?"":credential};t.after(()=>{process.env=env});
  let claims=0,removed=false,calls=0,state=null,body;
  const records={
   JoblyPushDelivery:{lease:"l1"},JoblyNotificationDevice:{fid:"fake"},UserDeviceSession:{revokedAt:scenario==="revoked"?"now":null},
   JoblyNotificationPreference:{settings:{push:scenario!=="opt-out"}},
   Notification:{id:"n1",userId:"owner",type:"NEW_APPLICATION",readAt:scenario==="read"?"now":null,locale:"fr",channels:{push:true},actionPayload:{private:"secret"}}
  };
  const db={
   rpc(){claims++;return {data:[{fid:"fake",sessionId:"s",notificationId:"n1",lease:"l1",userId:"owner",attempts:scenario==="exhausted"?6:1}]}},
   from(name){return {select(){return this},eq(){return this},is(){return this},maybeSingle(){return {data:records[name]}},update(v){if(name==="JoblyPushDelivery")state=v.state;return this},delete(){removed=true;return this}}}
  };
  t.mock.method(globalThis,"fetch",async(url,opts)=>{
   if(url==="https://oauth2.googleapis.com/token")return Response.json({access_token:"fixture"});
   calls++;body=JSON.parse(opts.body);
   if(scenario==="unregistered")return Response.json({error:{details:[{errorCode:"UNREGISTERED"}]}},{status:404});
   if(["busy","exhausted"].includes(scenario))return Response.json({},{status:429});
   return Response.json({name:"mock"});
  });
  const result=await runPushNotifications(db);
  assert.equal(state,expected);assert.equal(claims,expected?1:0);assert.equal(removed,scenario==="unregistered");
  assert.equal(calls,!expected||expected==="skipped"?0:1);
  assert.equal(result.sent,expected==="sent"?1:0);
  if(body){assert.equal(body.message.fid,"fake");assert.ok(!JSON.stringify(body).includes("secret"))}
 });
}
