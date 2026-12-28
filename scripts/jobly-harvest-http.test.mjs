// Isolated HTTP route contracts. No network, credentials, storage or production session.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {stripTypeScriptTypes} from "node:module";
import crypto from "node:crypto";
import test from "node:test";
import {storeCapture} from "../supabase/functions/job-harvest-ingest/recapture.mjs";
import {resolveEffectivePublicationDate} from "../supabase/functions/_shared/job-freshness.ts";
async function routes(shadow){
  const path="app/api/jobs/harvest/"+(shadow?"shadow/":"")+"route.ts";
  const code=(await readFile(path,"utf8")).replace(/^import .*;$/gm,"").replace(/^export /gm,"");
  const rowMap=new Map();
  let writes=0,fail=false;
  const db={from(table){
    assert.equal(table,"JobHarvestCapture");
    const filters={};let patch;
    return {select(){return this},eq(k,v){filters[k]=v;return this},update(p){patch=p;return this},
      insert(p){writes++;rowMap.set(p.sourceUrl,{...p,id:1});return{}},
      maybeSingle(){
        if(fail)return {error:{message:"test only"}};
        const row=[...rowMap.values()].find(r=>Object.entries(filters).every(([k,v])=>r[k]===v));
        if(row&&patch){Object.assign(row,patch);writes++}
        return {data:row??null}
      }}
  }};
  const mock={crypto,NextResponse:{json:(body,opt)=>({body,status:opt?.status||200})},
    storeCapture,resolveEffectivePublicationDate,adminClient:()=>db,getAuthUser:async r=>r.authorized?{id:"test"}:null,
    enforceApiRateLimit:async()=>null,collectPublicJobSources:async()=>({offers:[item],sources:[]})};
  const fn=new Function(...Object.keys(mock),stripTypeScriptTypes(code)+"\nreturn {POST,"+(shadow?"isExpired":"isExpired:isSourceExpired,collectStage")+"};")(...Object.values(mock));
  const item={sourceKey:"fixture",sourceUrl:"https://example.test/post",title:"Technicien",location:"Douala",publishedAt:new Date(Date.now()-86400000).toISOString(),countryCode:"CM",applicationProfile:{}};
  const send=(input,authorized=true)=>fn.POST({url:"https://jobly.test/api/jobs/harvest",headers:new Headers(),authorized,json:async()=>({items:[input]})});
  assert.equal((await send(item,false)).status,401);
  assert.equal(writes,0);
  assert.equal((await send(item)).status,200);
  const row=rowMap.get(item.sourceUrl);
  assert.equal(row.status,"PENDING");
  Object.assign(row,{attempts:3,status:"PROCESSED",jobId:"fixture",processedAt:"kept"});
  const before=structuredClone(row);
  for(let i=0;i<4;i++)assert.equal((await send(item)).status,200);
  assert.equal(writes,1);assert.deepEqual(row,before);
  const change={...item,location:"Yaoundé"};
  assert.equal((await send(change)).body.refreshed,1);
  assert.equal(row.discoveredAt,before.discoveredAt);
  assert.equal(row.location,"Yaoundé");
  Object.assign(row,{attempts:3,status:"QUARANTINED",lastError:"prior"});
  assert.equal((await send(item)).body.skipped,1);
  assert.equal(row.lastError,"prior");assert.equal(writes,2);
  const d="2026-12-31T05:30:00Z",t=Date.parse("2027-02-28T05:30:00Z");
  assert.equal(fn.isExpired(d,new Date(t)),false);
  assert.equal(fn.isExpired(d,new Date(t+1)),true);
  assert.equal(fn.isExpired(d,new Date(t-1),new Date(t-2).toISOString()),true);
  assert.equal(fn.isExpired(d,new Date(Date.parse(d)-1)),true);
  if(!shadow){
    fail=true;
    const result=await fn.collectStage(db,undefined,new Date());
    assert.equal(result.failed,1);assert.equal(result.captured,0);
  }
}
test("capture directe et ingestion manuelle",()=>routes(false));
test("capture shadow identique, modifiée et bloquée",()=>routes(true));
