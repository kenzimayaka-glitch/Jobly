import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import assert from "node:assert/strict";
import test from "node:test";
import {initializeHarvestLedger} from "./jobly-harvest-ledger.mjs";
import {harvestCycle} from "./jobly-harvest-cycle.mjs";
import {AFRICA_COUNTRIES} from "../supabase/functions/discover-jobs/source-registry.ts";
test("budget durable, permission, signal 429 et changement de marché",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"jobly-cycle-test-"));
 try{
  await initializeHarvestLedger(dir);
  const countries=AFRICA_COUNTRIES.map(x=>x.code);
  let now=Date.UTC(2026,11,10),calls=0,writes=0;
  const url="https://example.test/fixture";
  const sources=[{key:"fixture",status:"active",enabled:true,countries:["CM","GA"],captureMode:"http",url}];
  const p={authorizationRef:"isolated",url,approved:true,expiresAt:now+86400000,robotExpiry:now+86400000,minDelayMs:2000,
    intervalMs:1000,countries:["CM","GA"],maxRunsPerDay:4,maxRequestsPerDay:2,robotsChecked:true,noCost:true,replicationAllowed:true};
  const adapter={url,authorizationRef:p.authorizationRef,async oneRequest({redirect}){
    assert.equal(redirect,"error");calls++;
    return calls===1?{status:429,retryAfterMs:7200000}:{status:200,redirected:false}
  },async stage(_,ctx){assert.equal(ctx.country,"GA");writes++;return {accepted:1}}};
  const run=(change={})=>harvestCycle({dir,sources,countries,policy:{fixture:{...p,...change}},receipts:[],
    adapters:new Map([["fixture",adapter]]),clock:()=>now});
  for(const change of [{noCost:false},{approved:false},{url:"https://other.test"},{robotsChecked:false},{replicationAllowed:false},{robotExpiry:now}]){
    assert.equal((await run(change)).dispatched,false);
  }
  const denied=await run();assert.equal(denied.success,false);assert.equal(writes,0);
  now+=3600001;assert.equal((await run()).dispatched,false);
  now+=3600000;const replay=await run();assert.equal(replay.success,true);assert.equal(replay.accepted,1);
  now+=60000;assert.equal((await run()).dispatched,false);assert.equal(calls,2);assert.equal(writes,1);
 }finally{await rm(dir,{recursive:true,force:true})}
});
