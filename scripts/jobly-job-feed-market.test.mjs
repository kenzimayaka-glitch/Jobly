import {readFileSync} from "node:fs";
import {stripTypeScriptTypes} from "node:module";
import test from "node:test";
import assert from "node:assert/strict";

// Real GET, market policy and calendar cutoffs. No network, database, AI or login.
function source(file) {
  return stripTypeScriptTypes(readFileSync(file,"utf8").replace(/^import .*$/gm,"").replace(/^export /gm,""));
}
import {AFRICA_COUNTRIES} from "../lib/countries/africa.ts";
const code=source("lib/countries/africa.ts")+"\n"+source("lib/talentMarketEntitlements.ts")+"\n"+
  source("supabase/functions/_shared/job-freshness.ts")+"\n"+
  source("app/api/jobs/route.ts");
function fixture(country="Cameroun",rows=null,role="TALENT"){
  const day=n=>new Date(Date.now()+n*86400000).toISOString();
  const createdAt=day(-3);
  const sample={title:"Analyste",description:"Contrôle qualité",countryCode:"SN",isActive:true,opportunityType:"EMPLOI",
    sourcePublishedAt:createdAt,createdAt,applicationReady:false,applicationProfile:{},location:"Dakar"};
  const jobs=Array.from({length:82},(_,n)=>({...sample,id:"d"+n,companyId:"c"+n})).reverse();
  const company=jobs.map(j=>({id:j.companyId,name:"QA "+j.companyId}));
  jobs.push({...sample,id:"old",sourcePublishedAt:day(-80)},{...sample,id:"future",sourcePublishedAt:day(1)},
    {...sample,id:"closed",deadline:day(-1)},{...sample,id:"inactive",isActive:false});
  const tables={Job:rows?rows.map(entry=>({...sample,...entry})):jobs,Company:company,User:[{id:"u",authUserId:"a",country,role}],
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
  const deps={readMarkets:async(_db,code)=>[{countryCode:code}],readRemoteCM:async(_db,_now,code)=>({sourcePlatform:"Himalayas",countryCode:code}),getAuthUser:async()=>({id:"a"}),adminClient:()=>db,enforceApiRateLimit:async()=>null,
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

test("54 canonical local markets with real names and aliases",async()=>{
  const rows=AFRICA_COUNTRIES.map(c=>({id:c.code,countryCode:c.code,location:c.name}));
  assert.equal(rows.length,54);
  for(const c of AFRICA_COUNTRIES){
    for(const label of [c.code,c.name,...c.aliases]){
      const res=await fixture(label,rows).read("scope=local");
      assert.equal(res.status,200);
      assert.equal(res.data.market.countryName,c.name);
      assert.deepEqual(res.data.jobs.map(j=>j.id),[c.code],label);
    }
  }
});
test("do not suppress similarly named foreign markets, with or without ISO",async()=>{
  for(const [home,foreign] of [["NE","NG"],["GN","GQ"],["GN","GW"],["CG","CD"],["SD","SS"]]){
    const label=code=>AFRICA_COUNTRIES.find(c=>c.code===code).name;
    const rows=[{id:"a",countryCode:foreign,location:label(foreign)},
      {id:"b",countryCode:null,location:"Ville, "+label(foreign)},
      {id:"c",countryCode:home,location:label(home)},
      {id:"d",countryCode:null,location:"Ville, "+label(home)}];
    const res=await fixture(home,rows).read("scope=africa");
    assert.deepEqual(res.data.jobs.map(j=>j.id),["a","b"],home);
  }
});
test("synthetic monthly scale, no global truncation or fractional cursor",async()=>{
  const rows=AFRICA_COUNTRIES.flatMap(c=>Array.from({length:300},(_,i)=>({countryCode:c.code,location:c.name,id:c.code+"-"+i})));
  const feed=fixture("CM",rows);
  const end=await feed.read("scope=africa&page=795&limit=20");
  assert.equal(end.data.totalAvailable,15900);
  assert.equal(end.data.count,20);assert.equal(end.data.hasMore,false);
  const local=await feed.read("scope=local&page=1.9&limit=15.5");
  assert.equal(local.data.page,1);assert.equal(local.data.count,15);
  assert.equal(local.data.totalAvailable,300);
});

test("separate CM remote card, only authorized local first page, never leaks into ranking",async()=>{
 const res=await fixture().read("remoteCard=cm1");
 assert.equal(res.data.remoteCM.sourcePlatform,"Himalayas");
 assert.equal(res.data.totalAvailable,0);assert.equal(res.data.jobs.length,0);
 for(const [country,role,query] of [
  ["CM","TALENT","q=test"],["CM","TALENT","page=2"],["CM","TALENT","scope=africa"],
  ["CM","RECRUITER","page=1"],["SN","TALENT","page=1"]]){
   const v=await fixture(country,null,role).read("remoteCard=cm1&"+query);
   assert.equal(v.status,200);assert(!("remoteCM" in v.data));
 }
});

test("54 authorized local views, one projection, no client choice of another country",async()=>{
 for(const {code} of AFRICA_COUNTRIES){
  const {data}=await fixture(code).read("remoteCard=af1&country=ZZ");
  assert.equal(data.remoteCM.countryCode,code);
 }
 for(const q of ["remoteCard=af1&scope=africa","remoteCard=af1&q=title","remoteCard=af1&page=2"]){
  assert(!("remoteCM" in (await fixture("KE").read(q)).data));
 }
});
test("syndicated excerpts isolated by role, first page, local country, version",async()=>{
 for(const {code} of AFRICA_COUNTRIES){
  const {data}=await fixture(code).read("remoteCard=af2&country=ZZ");
  assert.equal(data.partnerOffers[0].countryCode,code);
  assert.equal(data.remoteCM.countryCode,code);
  assert(!data.jobs.some(j=>j.sourcePlatform==="RemoWork"));
 }
 for(const q of ["remoteCard=af1","remoteCard=af2&scope=africa","remoteCard=af2&q=title","remoteCard=af2&page=2"]){
   assert(!("partnerOffers" in (await fixture("CM").read(q)).data));
 }
 assert(!("partnerOffers" in (await fixture("CM",null,"RECRUITER").read("remoteCard=af2")).data));
});
