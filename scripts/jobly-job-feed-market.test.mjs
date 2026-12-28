import {readFileSync} from "node:fs";
import {stripTypeScriptTypes} from "node:module";
import test from "node:test";
import assert from "node:assert/strict";

// Real GET, market policy and calendar cutoffs. No network, database, AI or login.
function source(file) {
  return stripTypeScriptTypes(readFileSync(file,"utf8").replace(/^import .*$/gm,"").replace(/^export /gm,""));
}
const code=source("lib/talentMarketEntitlements.ts")+"\n"+
  source("supabase/functions/_shared/job-freshness.ts")+"\n"+
  source("app/api/jobs/route.ts");
function fixture(){
  const day=n=>new Date(Date.now()+n*86400000).toISOString();
  const createdAt=day(-3);
  const sample={title:"Analyste",description:"Contrôle qualité",countryCode:"SN",isActive:true,opportunityType:"EMPLOI",
    sourcePublishedAt:createdAt,createdAt,applicationReady:false,applicationProfile:{},location:"Dakar"};
  const jobs=Array.from({length:82},(_,n)=>({...sample,id:"d"+n,companyId:"c"+n})).reverse();
  const company=jobs.map(j=>({id:j.companyId,name:"QA "+j.companyId}));
  jobs.push({...sample,id:"old",sourcePublishedAt:day(-80)},{...sample,id:"future",sourcePublishedAt:day(1)},
    {...sample,id:"closed",deadline:day(-1)},{...sample,id:"inactive",isActive:false});
  const tables={Job:jobs,Company:company,User:[{id:"u",authUserId:"a",country:"Cameroun"}],
    Experience:[],Education:[],Profile:[],Skill:[],RecruiterJob:[]};
  const batches=[];
  const db={from(name){
    let rows=tables[name];
    if(!rows)throw new Error(name);
    return {
      select(){return this},order(){return this},gte(){return this},
      eq(k,v){rows=rows.filter(r=>r[k]===v);return this},
      in(k,v){if(name==="Company"){batches.push(v.length);assert.ok(v.length<=75)}
        rows=rows.filter(r=>v.includes(r[k]));return this},
      range(a,b){rows=rows.slice(a,b+1);return this},
      maybeSingle(){return {data:rows[0]??null}},
      then(ok){ok({data:rows})}
    };
  }};
  const deps={getAuthUser:async()=>({id:"a"}),adminClient:()=>db,enforceApiRateLimit:async()=>null,
    getActivePlanCode:async()=>"FREE",NextResponse:{json:(data,opt)=>({status:opt?.status??200,data})},
    cleanJobTitle:s=>s,cleanJobDescription:s=>s,cleanCompanyName:s=>s,extractCompanyNameFromDescription:()=>null,
    normalize:s=>String(s||"").toLowerCase().trim(),computeYearsExperience:()=>0,normalizeJobLanguage:s=>s,
    resolveApplicationContact:()=>({}),adaptiveMatch:()=>({matchPercent:19})};
  const get=Function(...Object.keys(deps),code+"\nreturn GET;")(...Object.values(deps));
  return {read:q=>get({url:"https://fixture.test/api/jobs?"+q}),batches};
}

test("FREE local empty, Africa read preserves actual freshness and weak matches",async()=>{
  const {read,batches}=fixture();
  const local=await read("page=1&limit=20");
  assert.equal(local.status,200);assert.equal(local.data.totalAvailable,0);
  const other=await read("scope=africa&limit=20&page=1");
  assert.equal(other.status,200);assert.equal(other.data.totalAvailable,82);
  assert.equal(other.data.hasMore,true);assert.equal(other.data.matchingCount,0);
  assert.deepEqual(batches,[75,7]);
  assert.ok(other.data.jobs.every(j=>j.offerStatus==="ACTIVE"&&!j.applicationReady));
  const last=await read("scope=africa&limit=20&page=5");
  assert.equal(last.data.count,2);assert.equal(last.data.hasMore,false);
  const one=await read("scope=africa&limit=20&q=QA%20c81");
  assert.equal(one.data.totalAvailable,1);assert.equal(one.data.jobs[0].id,"d81");
  assert.equal(one.data.jobs[0].company.name,"QA c81");
  const denied=await read("scope=countries&targetCountryCodes=CM%2CSN");
  assert.equal(denied.status,403);assert.equal(denied.data.code,"TALENT_MARKET_ENTITLEMENT_REQUIRED");
});
