import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {initializeHarvestLedger} from "./jobly-harvest-ledger.mjs";
import {minaCycle} from "./jobly-mina-cycle.mjs";

test("CM RSS through the real planner, bounded parser, geography and staging. No network.",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"jobly-local-"));
 try{
  await initializeHarvestLedger(dir);
  const now=Date.UTC(2026,11,20);
  const url="https://cm2024.minajobs.net/rss";
  const permission={url,authorizationRef:"SYNTHETIC",countries:["CM"],noCost:true,approved:true,robotsChecked:true,
    replicationAllowed:true,maxRequestsPerDay:2,maxRunsPerDay:2,intervalMs:5000,minDelayMs:5000,
    expiresAt:now+3600000,robotExpiry:now+3600000};
  let calls=0,writes=0;
  const policyRecord={url:new URL(url).origin+"/robots.txt",text:"User-agent: *\nAllow: /",checkedAt:now,
    authorizationRef:"SYNTHETIC",status:200};
  const row=(n,l,d=18)=>`<item><title>Administrateur logistique</title><link>https://cm2024.minajobs.net/emplois/fixture-${n}</link><city>${l}</city><pubDate>2026-12-${d}T08:00:00Z</pubDate></item>`;
  const transport=async(endpoint,opts)=>{
    calls++;assert.equal(endpoint,url);assert.equal(opts.credentials,"omit");assert.equal(opts.redirect,"error");
    const r=new Response("<rss><channel>"+row(1,"Douala")+row(1,"Douala")+row(2,"")+row(3,"Douala",25)+"</channel></rss>");
    Object.defineProperty(r,"url",{value:url});return r;
  };
  const stageForReview=async(rows,ctx)=>{
    writes++;assert.equal(ctx.country,"CM");assert.equal(rows.length,1);
    assert.equal(rows[0].location,"Douala");assert.equal(rows[0].published,"2026-12-18T08:00:00.000Z");
    return {accepted:1};
  };
  const run=(change={},patch={})=>minaCycle({dir,permission:{...permission,...patch},receipts:[],stageForReview,
    policyRecord:{...policyRecord,...change},transport,clock:()=>now});
  for(const change of [{status:403},{text:"User-agent: *\nDisallow: /rss"},{checkedAt:now-86400000},{authorizationRef:"other"}]){
    assert.equal((await run(change)).dispatched,false);
  }
  assert.equal((await run({},{replicationAllowed:false})).dispatched,false);
  assert.equal(calls,0);
  const outcome=await run();
  assert.equal(outcome.success,true);assert.equal(outcome.accepted,1);
  assert.equal(outcome.declined.LOCATION_REVIEW,1);assert.equal(Object.values(outcome.declined).reduce((a,b)=>a+b,0),2);
  assert.equal((await run()).dispatched,false);
  assert.equal(calls,1);assert.equal(writes,1);
 }finally{await rm(dir,{recursive:true,force:true})}
});
