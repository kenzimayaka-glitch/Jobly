import {collectMarkets} from "../lib/joblyPublisherFeed.ts";
const country=process.argv[2];
if(!["GH","CM","TZ","ZA","SN"].includes(country))throw Error("scope");
let at=0;
const fake={from(){let key="",patch={};return {
 update(p){patch=p;return this},eq(k,v){if(k==="market")key=v;return this},lte(){return this},select(){return this},
 async maybeSingle(){
   if(key!=="LOCK" && key!==country)return {data:null};
   if(patch.items)console.log("OBSERVED",country,patch.state,patch.raw_count,patch.items.length);
   return {data:{market:key,items:[],state:"EMPTY"}}
 }}}};
import {windowMarkets} from "../lib/joblyPublisherFeed.ts";
const part=[0,1,2,3].find(i=>windowMarkets(i,Date.now()).includes(country));
const result=await collectMarkets(fake,part,async(url,opts)=>{
 if(at++)await new Promise(done=>setTimeout(done,3100));
 return fetch(url,opts);
});
console.log("SOURCE_STATUS",result.status,at);
