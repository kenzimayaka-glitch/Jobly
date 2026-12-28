import {collectMarkets,display,windowMarkets,categories} from "../lib/joblyPublisherFeed.ts";
import {writeFileSync} from "node:fs";
const codes=process.argv.slice(2);
if(!codes.length||codes.some(k=>!categories.includes(k)&&k!=="ALL"))throw Error("market");
const observed=Date.now(),records=[],seen=new Set();
let blocked=false;
const fake={from(){let key="";return {
 update(p){this.patch=p;return this},eq(k,v){if(k==="market")key=v;return this},lte(){return this},select(){return this},
 async maybeSingle(){
  if(key!=="LOCK"&&(!codes.includes(key)||blocked))return {data:null};
  if(this.patch.items){
    if(this.patch.state==="THROTTLED")blocked=true;
    for(const row of this.patch.items){records.push({...row,expires_at:this.patch.expires_at});seen.add(row.key)}
    console.log("OBSERVED",key,this.patch.state,this.patch.raw_count,this.patch.items.length);
  }
  return {data:{market:key,items:[],state:"EMPTY"}}
 }}}};
let rules;
for(const part of [0,1,2,3]){
 if(!windowMarkets(part,observed).some(x=>codes.includes(x)&&x!=="ALL") && !(codes.includes("ALL")&&part===0))continue;
 const result=await collectMarkets(fake,part,async(url,opts)=>{
  if(url.endsWith("robots.txt")){
   if(!rules)rules=await fetch(url,opts);
   return rules.clone();
  }
  await new Promise(done=>setTimeout(done,1000));
  return fetch(url,opts);
 });
 console.log("SOURCE_STATUS",result.status);
 const index=codes.indexOf("ALL");if(index>=0)codes.splice(index,1);
 if(result.status==="ROBOTS_HOLD"||blocked)break;
}
const partnerOffers=display(records,"CM",observed+50000);
console.log("SCOPE union",seen.size,"CM",partnerOffers.length,"countries",new Set(records.flatMap(x=>x.eligible)).size);
if(process.env.JOBLY_CAPTURE==="1"){
 if(!partnerOffers.length)throw Error("No eligible CM record");
 writeFileSync(process.env.RUNNER_TEMP+"/market.json",JSON.stringify({partnerOffers,observed,countryCode:"CM",validUntil:partnerOffers[0].validUntil}),{mode:0o600});
 console.log("FIRST_CM",partnerOffers[0].sourceKey);
}
