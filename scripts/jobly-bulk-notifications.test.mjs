import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";
import { preferences, pushAllowed, safePush } from "../lib/jobly-notifications.ts";

// Execute the real worker and cron with in-memory PostgREST, clock, identity and
// transport. No process environment, device data or network is accessible.
function code(path) {
  const raw=readFileSync(path,"utf8").replace(/^import .*$/gm,"").replace(/^export /gm,"");
  return stripTypeScriptTypes(raw,{mode:"transform"});
}
const worker=code("lib/jobly-notification-worker.ts");
const cron=code("app/api/cron/jobly-notifications/route.ts");
function fixture(size,options={}){
  const queue=Array.from({length:size},(_,i)=>({
    notificationId:"n"+i, userId:"u", fid:options.sameDevice?"d":"d"+i,
    sessionId:"s",lease:"l"+i, attempts:1, state:"sending",
  }));
  const state={claims:0,auth:0,clock:0,active:0,parallel:0,posts:[],finished:[],invalid:[],events:[]};
  const db={
    async rpc(name,{p_limit}){
      state.events.push(name);
      if(name==="jobly_due_notification_reminders")return {data:0};
      if(name==="jobly_claim_match_scans"){
        if(options.matchError)throw Error("simulated");
        await Promise.resolve();
        state.events.push("match-complete");
        return {data:[]};
      }
      if(name!=="jobly_claim_push"||p_limit!==4)state.invalid.push(name);
      state.claims++;
      if(options.claimError===state.claims)return {error:"simulated"};
      if(options.slowClaim)state.clock+=46000;
      return {data:queue.splice(0,p_limit)};
    },
    from(table){
      const filter={};let patch;
      return {
        select(){return this;},eq(key,val){filter[key]=val;return this;},is(){return this;},
        update(values){patch=values;return this;},
        then(resolve){
          if(table==="JoblyPushDelivery"){
            if(!filter.lease||!filter.notificationId||!filter.fid||patch.lease!==null)state.invalid.push("lease");
            state.finished.push({...patch,id:filter.notificationId});
          }
          resolve({error:null});
        },
        maybeSingle(){
          const records={
            JoblyNotificationDevice:options.unbound?null:{fid:filter.fid},
            UserDeviceSession:{revokedAt:options.revokedAfter===state.posts.length?"revoked":null},
            JoblyNotificationPreference:{settings:{push:!options.optOut}},
            JoblyPushDelivery:{lease:options.lostLease?"different":filter.lease},
            Notification:{id:filter.id,userId:"u",type:"NEW_APPLICATION",readAt:null,
              locale:"fr",channels:{push:true},actionPayload:{private:"hidden"}},
          };
          return {data:records[table]};
        },
      };
    }
  };
  const env={JOBLY_FCM_AUTH_MODE:"vercel-wif",JOBLY_NOTIFICATIONS_ENABLED:options.disabled?"false":"true",CRON_SECRET:"fixture"};
  const context={
    preferences,pushAllowed,safePush,NextResponse:Response,adminClient:()=>db,AbortSignal,
    Date:class extends Date {static now(){return state.clock;}},
    process:{env},joblyFederatedSender:async()=>{state.auth++;return "local";},
    fetch:async(url,config)=>{
      if(!url.startsWith("https://fcm.googleapis.com/")||config.headers.Authorization!=="Bearer local"||
          config.body.includes("hidden"))state.invalid.push("transport");
      state.posts.push(JSON.parse(config.body).message.data.id);
      state.active++;
      state.parallel=Math.max(state.parallel,state.active);
      await new Promise(resolve=>setImmediate(resolve));
      state.active--;
      if(options.slowSend)state.clock+=46000;
      if(options.ambiguous)throw Error("no response");
      return Response.json({},{status:options.status||200});
    }
  };
  const handler=runInNewContext(worker+"\n"+cron+"\n;({runPushNotifications,GET})",context);
  const get=auth=>handler.GET({headers:new Headers({authorization:"Bearer "+auth})});
  return {state,queue,send:()=>handler.runPushNotifications(db,"test"),get};
}

test("R03 cron completes matching before delivery, uses one identity and four concurrent installations",async()=>{
  const {state,queue,get}=fixture(37);
  const response=await get("fixture");
  assert.equal(response.status,200);
  const {push}=await response.json();
  assert.equal(push.sent,37);assert.equal(push.claimed,37);
  assert.equal(push.batches,10);assert.equal(push.stop,"drained");assert.equal(push.mayHaveMore,false);
  assert.deepEqual(state.events.slice(0,4),["jobly_due_notification_reminders","jobly_claim_match_scans","match-complete","jobly_claim_push"]);
  assert.equal(state.parallel,4);assert.equal(state.auth,1);assert.equal(queue.length,0);
  assert.equal(new Set(state.posts).size,37);assert.deepEqual(state.invalid,[]);
});
test("R03 claims are bounded and report saturation, next invocation handles the tail",async()=>{
  const {state,queue,send}=fixture(101);
  const first=await send();
  assert.equal(first.stop,"limit");assert.equal(first.mayHaveMore,true);assert.equal(first.sent,100);
  assert.equal(queue.length,1);assert.equal(state.auth,1);
  const last=await send();assert.equal(last.sent,1);assert.equal(last.stop,"drained");
  assert.equal(new Set(state.posts).size,101);assert.equal(state.auth,2);assert.deepEqual(state.invalid,[]);
});
test("R03 same installation is sequential and revoked sessions stop immediately",async()=>{
  const {state,send}=fixture(9,{sameDevice:true,revokedAfter:1});
  const r=await send();assert.equal(r.sent,1);assert.equal(r.skipped,8);
  assert.equal(state.parallel,1);assert.deepEqual(state.posts,["n0"]);assert.deepEqual(state.invalid,[]);
});
for(const scenario of ["lostLease","unbound","optOut"]){
  test("R03 no push after "+scenario,async()=>{
    const {state,send}=fixture(8,{[scenario]:true});
    const r=await send();assert.equal(r.skipped,8);assert.equal(state.posts.length,0);
    assert.equal(state.finished.length,scenario==="lostLease"?0:8);assert.deepEqual(state.invalid,[]);
  });
}
test("R03 budget expiry after claiming restores unattempted rows without consuming retries",async()=>{
  const {state,send}=fixture(12,{slowClaim:true});
  const r=await send();assert.equal(r.stop,"deadline");assert.equal(r.mayHaveMore,true);
  assert.equal(state.claims,1);assert.equal(r.deferred,4);assert.equal(state.posts.length,0);
  assert.equal(state.finished.length,4);assert.ok(state.finished.every(item=>item.state==="pending"&&item.attempts===0));
  assert.deepEqual(state.invalid,[]);
});
test("R03 no further batch after slow delivery",async()=>{
  const {state,send}=fixture(12,{slowSend:true,sameDevice:true});
  const r=await send();assert.equal(r.stop,"deadline");assert.equal(r.sent,1);
  assert.equal(state.claims,1);assert.equal(r.deferred,3);assert.deepEqual(state.invalid,[]);
});
test("R03 provider throttling delays retry, leaves the rest of the queue untouched",async()=>{
  const {state,queue,send}=fixture(14,{status:429});
  const r=await send();assert.equal(r.stop,"provider");assert.equal(r.failed,4);assert.equal(r.sent,0);
  assert.equal(state.claims,1);assert.equal(queue.length,10);
  assert.ok(state.finished.every(item=>item.state==="pending"&&Date.parse(item.availableAt)>state.clock));
  assert.deepEqual(state.invalid,[]);
});
test("R03 ambiguous delivery keeps lease and prevents immediate retry",async()=>{
  const {state,send}=fixture(11,{ambiguous:true,sameDevice:true});
  const r=await send();assert.equal(r.stop,"provider");assert.equal(r.failed,1);
  assert.equal(r.deferred,3);assert.equal(state.posts.length,1);
  assert.ok(!state.finished.some(x=>x.id==="n0"));assert.deepEqual(state.invalid,[]);
});
test("R03 a failed claim keeps the earlier delivery counters",async()=>{
  const {state,send}=fixture(12,{claimError:2});
  const r=await send();assert.equal(r.stop,"claim-error");assert.equal(r.sent,4);
  assert.equal(r.mayHaveMore,true);assert.equal(state.auth,1);assert.deepEqual(state.invalid,[]);
});
test("R03 matcher failure does not starve unrelated pending notices",async()=>{
  const {get}=fixture(5,{matchError:true});
  const r=await (await get("fixture")).json();assert.equal(r.matching.failed,true);assert.equal(r.push.sent,5);
});
test("R03 disabled or unauthorised cron cannot claim or send",async()=>{
  const {state,get}=fixture(9,{disabled:true});
  assert.equal((await get("wrong")).status,401);
  assert.equal((await (await get("fixture")).json()).enabled,false);
  assert.equal(state.auth,0);assert.deepEqual(state.events,[]);assert.deepEqual(state.posts,[]);
});
