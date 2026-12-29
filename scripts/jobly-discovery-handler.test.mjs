import assert from "node:assert/strict";
import test from "node:test";
import {readFile} from "node:fs/promises";
import {stripTypeScriptTypes} from "node:module";
import {publicationDecision} from "../supabase/functions/discover-jobs/publication-decision.ts";
import {extractSourceDeadline} from "../supabase/functions/discover-jobs/date-extraction.ts";
import {claimDiscovery,finishDiscovery,heldKeys} from "../supabase/functions/discover-jobs/discovery-window.ts";
const moduleText=(await readFile("supabase/functions/discover-jobs/index.ts","utf8")).replace(/^import .*;$/gm,"");
const compile=stripTypeScriptTypes(moduleText);
const now=Date.now(),day=86400000;
const row={url:"https://example.test/1",title:"Recrutement d’un responsable logistique",company:"Exemple",
  published:new Date(now-day).toISOString(),location:"Douala",
  description:"Missions : Gérer les stocks du dépôt et préparer les expéditions.\nProfil : Rigueur et autonomie.\nExpérience : Trois ans en logistique.\nCompétences : Gestion des transports."};
async function run(dry,old=null,ambiguous=false,lost=false){
 let handler,reads=0,http=0;const writes=[];
 const db={rpc(name,args){
    if(name==="jobly_discovery_take"){
      assert.deepEqual(args.p_keys,["fne"]);
      return {data:[{k:"fne",state:{},token:dry?null:"test",cap:6}]};
    }
    assert.equal(name,"jobly_discovery_finish");
    assert(!dry);
    return {data:!lost};
   },from(table){
   let patch;
   return {select(){return this},eq(){return this},lt(){return this},limit(n){if(table==='Job'){assert.equal(n,50);return {data:[]}}assert.equal(n,2);return {data:ambiguous?[{id:"c"},{id:"d"}]:[{id:"c",website:"https://example.test",logoUrl:"fixture"}]}},
     maybeSingle(){reads++;return {data:table==="Company"?{id:"c",website:"https://example.test",logoUrl:"fixture"}:old?.createdAt && old?.contentHash && reads>1 ? null : old}},
     insert(obj){writes.push({table,action:"insert",obj});return this},
     update(obj){writes.push({table,action:"update",obj});return this}
   };
 }};
 const deps={Deno:{env:{get:()=>undefined},serve:fn=>{handler=fn}},createClient:()=>db,
  fetch:()=>{http++;throw Error("offline")},extractSourceDeadline,publicationDecision,
  buildSourceRunPlan:()=>["fne","devnetjobs","unjobnet","anpetogo"].map(key=>({key,name:"Fixture",url:row.url,countries:["CM"],enabled:true})),resolveSourceUrl:s=>s,
  heldKeys,claimDiscovery,finishDiscovery,discoverSlice:async source=>{if(source.key!=="fne")throw Error("BLOCKED");return {next:{},partial:false,stats:{},items:[row,{...row,url:"https://example.test/2",location:""},
      {...row,url:"https://example.test/3",deadline:new Date(now-day).toISOString()}]}}};
 new Function(...Object.keys(deps),compile)(...Object.values(deps));
 const response=await handler(new Request("https://example.test/discover",{method:"POST",
   headers:{"x-jobly-country":"CM","x-jobly-dry-run":String(dry),"x-jobly-backfill":String(dry)},body:"{}"}));
 const data=await response.json();
 assert.equal(http,0);assert.equal(data.sources[0].error,lost?"CHECKPOINT_REJECTED":undefined);assert.equal(data.sources.filter(x=>x.error==="DISTRIBUTION_REVIEW").length,3);
 assert.equal(data.discovered,3);assert(reads>=3);
 return {writes,data};
}
test("projection cannot backfill or expire data and mirrors publication filters",async()=>{
 const {data,writes}=await run(true);
 assert.equal(writes.length,0);assert.equal(data.offers.length,1);
 assert.equal(data.reviewReasons.LOCATION_REVIEW,1);
 assert.equal(data.offers[0].country,"CM");
 assert.equal(data.offers[0].normalizedContent.missions.length,1);
 assert.equal(data.publication,false);
});
test("actual handler on memory store, only admissible source-only discovery is saved",async()=>{
 const {data,writes}=await run(false);
 assert.equal(data.inserted,1);
 const inserted=writes.filter(w=>w.action==="insert");
 assert.equal(inserted.length,1);assert.equal(inserted[0].table,"Job");
 assert.equal(inserted[0].obj.countryCode,"CM");
 assert.equal(inserted[0].obj.applicationReady,false);
 assert.equal(inserted[0].obj.sourcePublishedAt,row.published);
 const replay=await run(true,{isActive:false,id:"old",createdAt:row.published});
 assert.equal(replay.data.offers.length,0);assert.equal(replay.writes.length,0);
});

test("ambiguous company never takes a random identity or aborts subsequent checks",async()=>{
 const {writes,data}=await run(false,null,true);
 assert.equal(data.reviewReasons.AMBIGUOUS_EMPLOYER,1); assert.equal(data.reviewReasons.LOCATION_REVIEW,1);
 assert.equal(writes.filter(x=>x.action==="insert").length,0);
});
test("lost checkpoint after insert replays as touch and never requeues unchanged content",async()=>{
  const initial=await run(false,null,false,true);
  assert.equal(initial.data.ok,false);
  assert.equal(initial.data.sources[0].checkpoint,"UNCONFIRMED");
  const persisted=initial.writes.find(w=>w.action==="insert").obj;
  persisted.id="existing";
  persisted.createdAt=persisted.lastSeenAt;
  persisted.sourcePublishedAt=persisted.sourcePublishedAt.replace("Z","+00:00");
  const replay=await run(false,persisted);
  assert.equal(replay.data.inserted,0);assert.equal(replay.data.updated,0);
  assert.equal(replay.data.aiQueued,0);
  assert.equal(replay.writes.length,1);
  assert.deepEqual(Object.keys(replay.writes[0].obj),["lastSeenAt"]);
});
test("same externalId but conflicting URL never modifies the old record",async()=>{
  const res=await run(false,{id:"existing",sourceUrl:"https://example.test/other",isActive:true});
  assert.equal(res.data.reviewReasons.URL_CONFLICT,3);
  assert.equal(res.writes.length,0);
});