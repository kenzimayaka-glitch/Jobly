import {readRemoteCM,refreshRemoteCM,eligibleMarkets} from "../lib/joblyRemoteCM.ts";
import test from "node:test";
import assert from "node:assert/strict";
const now=Date.UTC(2026,11,28,6);
const job={guid:"synthetic",title:"Test",excerpt:"<p>Poste de test</p>",companyName:"Exemple",pubDate:now/1000-5,
 expiryDate:now/1000+7*86400,employmentType:"Full Time",locationRestrictions:["Cameroon"],
 applicationLink:"https://himalayas.app/companies/example-company/jobs/example-job?utm_source=api"};
function memory(){
 let data=null;
 return {from(table){
  assert.equal(table,"JoblyRemotePilotCM");
  let action=null,accepted=true;
  return {select(){return this},eq(k,x){accepted&&=data?.[k]===x;return this},gt(k,x){accepted&&=data?.[k]>x;return this},
   lte(k,x){accepted&&=data?.[k]<=x;return this},
   update(row){action=()=>{data={...data,...row}};return this},
   insert(row){action=()=>{if(data)accepted=false;else data=row};return this},
   maybeSingle(){if(accepted)action?.();return {data:accepted?data:null}}};
 }};
}
const send=(first,second)=>async (url,options)=>{
 assert.equal(options.redirect,"error");assert.equal(options.credentials,"omit");
 return url.includes("search?")?Response.json({jobs:[first]}):Response.json({job:second});
};
test("single authorized remote slot, unchanged link, no invented publication, no replay",async()=>{
 const db=memory();
 assert.equal(await refreshRemoteCM(db,now,send(job,job)),"READY");
 const item=await readRemoteCM(db,now+1);
 assert.equal(item.sourceUrl,job.applicationLink);assert.equal(item.applicationReady,false);
 assert.equal(item.sourcePlatform,"Himalayas");assert.equal(item.description,"Poste de test");
 assert(!("sourcePublishedAt" in item));assert(!("publishedAt" in item));
 assert.equal(await refreshRemoteCM(db,now+5000,send(job,job)),"QUOTA");
 assert.equal(await readRemoteCM(db,now+86400000),null);
});
test("unknown eligibility, withdrawn, mismatched, expired and quota backoff",async()=>{
 for(const change of [{locationRestrictions:[]},{locationRestrictions:["ZA"]},{guid:"other"},{expiryDate:now/1000-1},
  {applicationLink:"https://example.test/unsafe"},{pubDate:now/1000+86400}]){
  const db=memory();assert.equal(await refreshRemoteCM(db,now,send(job,{...job,...change})),"HOLD");
  assert.equal(await readRemoteCM(db,now),null);
 }
 const db=memory();
 assert.equal(await refreshRemoteCM(db,now,async()=>new Response("",{status:429,headers:{"Retry-After":"259200"}})),"THROTTLED");
 assert.equal(await refreshRemoteCM(db,now+172800000,send(job,job)),"QUOTA");
});

test("54 explicit eligibilities, one guid, no redistribution of allowed market array",async()=>{
 const markets={"AO":"Angola","BF":"Burkina Faso","BI":"Burundi","BJ":"Benin","BW":"Botswana","CD":"Congo, The Democratic Republic of the","CF":"Central African Republic","CG":"Congo","CI":"Côte d'Ivoire","CM":"Cameroon","CV":"Cabo Verde","DJ":"Djibouti","DZ":"Algeria","EG":"Egypt","ER":"Eritrea","ET":"Ethiopia","GA":"Gabon","GH":"Ghana","GM":"Gambia","GN":"Guinea","GQ":"Equatorial Guinea","GW":"Guinea-Bissau","KE":"Kenya","KM":"Comoros","LR":"Liberia","LS":"Lesotho","LY":"Libya","MA":"Morocco","MG":"Madagascar","ML":"Mali","MR":"Mauritania","MU":"Mauritius","MW":"Malawi","MZ":"Mozambique","NA":"Namibia","NE":"Niger","NG":"Nigeria","RW":"Rwanda","SC":"Seychelles","SD":"Sudan","SL":"Sierra Leone","SN":"Senegal","SO":"Somalia","SS":"South Sudan","ST":"Sao Tome and Principe","SZ":"Eswatini","TD":"Chad","TG":"Togo","TN":"Tunisia","TZ":"Tanzania","UG":"Uganda","ZA":"South Africa","ZM":"Zambia","ZW":"Zimbabwe"};
 const all=Object.values(markets);
 assert.equal(eligibleMarkets(all).length,54);
 assert.deepEqual(eligibleMarkets(["Worldwide","Africa","EU","Cameroun and others"]),[]);
 const shared={...job,locationRestrictions:all};
 const db=memory();assert.equal(await refreshRemoteCM(db,now,send(shared,shared)),"READY");
 const seen=new Set();
 for(const c of Object.keys(markets)){
   const r=await readRemoteCM(db,now+1,c);
   assert.equal(r.countryCode,c);assert.equal(r.sourceUrl,job.applicationLink);assert(!("eligibleCodes" in r));seen.add(r.id);
 }
 assert.equal(seen.size,1);
 assert.equal(await readRemoteCM(db,now+1,"ZZ"),null);
 const limited=memory();
 assert.equal(await refreshRemoteCM(limited,now,send(shared,job)),"READY");
 assert.equal(await readRemoteCM(limited,now+1,"SN"),null);
 assert.equal((await readRemoteCM(limited,now+1,"CM")).countryCode,"CM");
});