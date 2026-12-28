// Clause 113, https://himalayas.app/terms. Only the Jobly app with visible attribution.
// Excluded from Job, syndication, application processing, AI, alerts and monthly receipts.
import {createHash} from "node:crypto";
type Store={from:(name:string)=>any};
const labels:Record<string,string>={"AO":"Angola","BF":"Burkina Faso","BI":"Burundi","BJ":"Benin","BW":"Botswana","CD":"Congo, The Democratic Republic of the","CF":"Central African Republic","CG":"Congo","CI":"Côte d'Ivoire","CM":"Cameroon","CV":"Cabo Verde","DJ":"Djibouti","DZ":"Algeria","EG":"Egypt","ER":"Eritrea","ET":"Ethiopia","GA":"Gabon","GH":"Ghana","GM":"Gambia","GN":"Guinea","GQ":"Equatorial Guinea","GW":"Guinea-Bissau","KE":"Kenya","KM":"Comoros","LR":"Liberia","LS":"Lesotho","LY":"Libya","MA":"Morocco","MG":"Madagascar","ML":"Mali","MR":"Mauritania","MU":"Mauritius","MW":"Malawi","MZ":"Mozambique","NA":"Namibia","NE":"Niger","NG":"Nigeria","RW":"Rwanda","SC":"Seychelles","SD":"Sudan","SL":"Sierra Leone","SN":"Senegal","SO":"Somalia","SS":"South Sudan","ST":"Sao Tome and Principe","SZ":"Eswatini","TD":"Chad","TG":"Togo","TN":"Tunisia","TZ":"Tanzania","UG":"Uganda","ZA":"South Africa","ZM":"Zambia","ZW":"Zimbabwe"};
export function eligibleMarkets(locations:unknown):string[]{
 if(!Array.isArray(locations))return [];
 const permitted=new Set(locations);
 return Object.keys(labels).filter(code=>permitted.has(code)||permitted.has(labels[code]));
}
const table="JoblyRemotePilotCM";
const api="https://himalayas.app/jobs/api";
const day=86400000;
const link=/^https:\/\/himalayas\.app\/companies\/[\w-]+\/jobs\/[\w-]+(?:\?utm_source=api)?$/;
const iso=(t:number)=>new Date(t).toISOString();
const text=(x:unknown,n:number)=>typeof x==="string"?x.replace(/<[^>]*>/g," ").replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g," ").replace(/\s+/g," ").trim().slice(0,n):"";
function candidate(j:any,now:number){
 return typeof j?.guid==="string" && j.guid.length>0 && typeof j.applicationLink==="string" &&
  link.test(j.applicationLink) && text(j.title,180) && !/(@|https?:\/\/|[0-9]{7,})/i.test([j.title,j.excerpt,j.companyName].join(" ")) &&
  !/(application fee|payment required|transfer money|must (live|reside|be (based|located)) in|residents only)/i.test(text(j.description,30000)) && text(j.excerpt,1100) && text(j.companyName,180) &&
  ["Full Time","Part Time","Contractor","Temporary"].includes(j.employmentType) &&
  Array.isArray(j.locationRestrictions) && j.locationRestrictions.some((x:unknown)=>x==="CM"||x==="Cameroon") &&
  Number.isSafeInteger(j.pubDate) && j.pubDate*1000<=now && j.pubDate*1000>now-30*day &&
  Number.isSafeInteger(j.expiryDate) && j.expiryDate*1000>now+3600000 && j.expiryDate*1000<now+366*day;
}
export async function refreshRemoteCM(db:Store,now:number,transport:typeof fetch=fetch){
 const start=iso(now);
 let next=Math.max(now+23*3600000,(Math.floor(now/day)+1)*day);
 const base={reserved_at:start,next_at:iso(next),state:"LOCKED",item:null,until_at:null};
 const prior=await db.from(table).select("next_at,reserved_at").eq("id",1).maybeSingle();
 if(prior.error)return "UNAVAILABLE";
 if(prior.data&&Date.parse(prior.data.next_at)>now)return "QUOTA";
 const locked=prior.data?await db.from(table).update(base).eq("id",1).eq("reserved_at",prior.data.reserved_at)
   .lte("next_at",start).select("id").maybeSingle():await db.from(table).insert({id:1,...base}).select("id").maybeSingle();
 if(locked.error||!locked.data)return "CONFLICT";
 let state="HOLD",item=null,until:string|null=null;
 const read=async(url:string)=>{
  const r=await transport(url,{signal:AbortSignal.timeout(5500),credentials:"omit",redirect:"error",cache:"no-store",
    headers:{Accept:"application/json","User-Agent":"Jobly/1.0 (+https://jobly-c0651.vercel.app)"}});
  if(r.status===429||r.status===503){
   const wait=r.headers.get("retry-after")||"";
   const retry=/^\d+$/.test(wait)?now+Number(wait)*1000:Date.parse(wait);
   next=Math.max(now+2*day,Number.isFinite(retry)&&retry<8640000000000000?retry:0);
   state="THROTTLED";
  }
  if(!r.ok||r.redirected||!r.headers.get("content-type")?.includes("application/json")||!r.body){
   await r.body?.cancel();throw Error("UNAVAILABLE");
  }
  const reader=r.body.getReader(),decoder=new TextDecoder();
  let count=0,body="";
  try{
   for(;;){
    const part=await reader.read();if(part.done)break;
    count+=part.value.length;if(count>3500000)throw Error("BODY_LIMIT");
    body+=decoder.decode(part.value,{stream:true});
   }
  }finally{await reader.cancel().catch(()=>{});}
  return JSON.parse(body+decoder.decode());
 };
 try{
  const list=await read(api+"/search?country=CM&exclude_worldwide=true&sort=recent");
  if(!Array.isArray(list.jobs))throw Error("SCHEMA");
  const first=list.jobs.slice(0,20).find((j:any)=>candidate(j,now));
  if(!first)state="EMPTY";
  else{
   const {job}=await read(api+new URL(first.applicationLink).pathname);
   if(!candidate(job,now)||job.guid!==first.guid||job.applicationLink!==first.applicationLink)throw Error("MISMATCH");
   until=iso(Math.min(now+day,job.expiryDate*1000));
   item={id:createHash("sha256").update(job.guid).digest("hex"),countryCode:"CM",sourcePlatform:"Himalayas",
    eligibleCodes:eligibleMarkets(job.locationRestrictions).filter(code=>eligibleMarkets(first.locationRestrictions).includes(code)),
    sourceUrl:job.applicationLink,title:text(job.title,180),companyName:text(job.companyName,180),
    contractType:job.employmentType,description:text(job.excerpt,1100),remoteMode:"REMOTE",applicationReady:false,
    deadline:iso(job.expiryDate*1000),validUntil:until};
   state="READY";
  }
 }catch{if(String(state)!=="THROTTLED")state="HOLD";until=null;item=null;}
 const done=await db.from(table).update({state,item,until_at:until,next_at:iso(next)})
   .eq("id",1).eq("reserved_at",start).eq("state","LOCKED").select("id").maybeSingle();
 return done.error||!done.data?"CONFLICT":state;
}
export async function readRemoteCM(db:Store,now:number,market="CM"){
 if(!Object.prototype.hasOwnProperty.call(labels,market))return null;
 const {data,error}=await db.from(table).select("item,until_at").eq("id",1).eq("state","READY").gt("until_at",iso(now)).maybeSingle();
 const x=data?.item;
 if(error||!x||x.countryCode!=="CM"||x.sourcePlatform!=="Himalayas"||!link.test(x.sourceUrl)||x.applicationReady!==false||
   !(Date.parse(x.validUntil)>now && Date.parse(x.validUntil)===Date.parse(data.until_at) && Date.parse(x.deadline)>now))return null;
 const {eligibleCodes,...display}=x;
 if(!(Array.isArray(eligibleCodes)?eligibleCodes.includes(market):market==="CM"))return null;
 return {...display,countryCode:market};
}
