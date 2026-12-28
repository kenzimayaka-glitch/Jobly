import {mkdtemp,rm,mkdir,rmdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import assert from "node:assert/strict";
import {initializeHarvestLedger,reserveHarvest,settleHarvest} from "./jobly-harvest-ledger.mjs";

const dir=await mkdtemp(join(tmpdir(),"jobly-synthetic-"));
const now=Date.UTC(2026,11,1);
const countries=["CM",...Array.from({length:53},(_,i)=>"T"+i)];
const s={key:"test",url:"https://example.test",status:"active",enabled:true,countries:["CM"],captureMode:"http"};
const p={approved:true,authorizationRef:"fixture",expiresAt:now+259200000,maxRunsPerDay:1,intervalMs:1000,countries:s.countries};
const input={sources:[s],countries,now,policy:{test:p}};
const at=ms=>reserveHarvest(dir,{...input,now:now+ms});
const result={now,accepted:0,success:false,retryAfterMs:90000000};
try{
  await assert.rejects(at(0),{code:"ENOENT"});
  await initializeHarvestLedger(dir);
  await assert.rejects(initializeHarvestLedger(dir),{code:"EEXIST"});
  await mkdir(join(dir,".harvest-lock"));
  await assert.rejects(at(0),{code:"EEXIST"});
  await rmdir(join(dir,".harvest-lock"));
  const {lease}=await at(0);
  assert.equal(lease.country,"CM");
  assert.equal((await at(0)).lease,null);
  await assert.rejects(settleHarvest(dir,{...lease,id:"stale"},result),/LEASE_CONFLICT/);
  await settleHarvest(dir,lease,result);
  await assert.rejects(settleHarvest(dir,lease,result),/LEASE_CONFLICT/);
  assert.equal((await at(86400000)).lease,null);
  await assert.rejects(at(0),/CLOCK_INVALID/);
  const next=await at(90000000);
  assert.notEqual(next.lease.id,lease.id);
  await settleHarvest(dir,next.lease,{now:now+90000000,accepted:1,success:true});
  assert.equal((await at(90010000)).lease,null);
  console.log("ledger checks",11);
}finally{
  await rm(dir,{recursive:true,force:true});
}
