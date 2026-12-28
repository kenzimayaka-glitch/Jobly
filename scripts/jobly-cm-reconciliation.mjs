// Offline review of facts supplied by authorized partners. No crawler, no publication.
import {fneFacts,fneLink,minaJob} from "../supabase/functions/discover-jobs/cm-public.ts";
import {createHash} from "node:crypto";
const clean=s=>String(s??"").normalize("NFD").replace(/\p{Mark}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const byRegion={
 AD:["adamaoua","adamawa","ngaoundere"],CE:["centre","center","yaounde"],
 ES:["est","east","bertoua"],EN:["extreme nord","far north","maroua"],
 LT:["littoral","douala","edea"],NO:["nord","north","garoua"],
 NW:["nord ouest","north west","northwest","bamenda"],OU:["ouest","west","bafoussam"],
 SU:["sud","south","ebolowa","kribi"],SW:["sud ouest","south west","southwest","buea","limbe"]
};
export function localRegion(location){
 const fragments=clean(location).replace(/\b(region du|region de l|region de|region|cameroun|cameroon)\b/g," ");
 const matches=new Set();let place=" "+fragments.replace(/\s+/g," ").trim()+" ";
 const names=Object.entries(byRegion).flatMap(([region,keys])=>keys.map(k=>[k,region])).sort((a,b)=>b[0].length-a[0].length);
 for(const [name,region] of names){
    if(place.includes(" "+name+" ")){
       matches.add(region);
       place=place.replaceAll(" "+name+" "," _ ");
    }
 }
 return matches.size===1?[...matches][0]:null;
}
function day(text){
 const t=clean(text).match(/^(\d{1,2}) ([a-z]+) (\d{4})$/);
 if(!t)return null;
 const m="janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre".split(" ").indexOf(t[2]);
 if(m<0)return null;
 const d=new Date(Date.UTC(+t[3],m,+t[1]));
 return d.getUTCDate()===+t[1]?d.getTime()-3600000:null;
}
export function assess(x,now){
 const fne=x.source==="fne";
 if(!["fne","minajobs"].includes(x.source))return {state:"SOURCE"};
 const url=fne?fneLink(x.url,"detail"):minaJob(x.url,"CM");
 if(!url)return {state:"LINK"};
 const facts=fne?fneFacts(x.facts):null;
 const start=fne?Date.parse(facts.published):day(x.published);
 const end=fne?Date.parse(facts.deadline):day(x.deadline);
 const region=localRegion(facts?.location||x.location);
 const ref=fne?url.match(/NET-OE-\d{4}-\d{6}$/i)?.[0]:url.match(/-(\d+)$/)?.[1];
 if(!ref||!region||x.country!=="CM"||x.remote!==false)return {state:"LOCATION"};
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<start||start>now)return {state:"DATE"};
 // At date precision stop on entering the closing date until the exact time is confirmed.
 if(now>=end||now-start>=30*86400000)return {state:"STALE"};
 if(x.kind!=="EMPLOI"||!["CDI","CDD","FULL_TIME","PART_TIME"].includes(x.contract)||
    /\b(stagiaire|stage|intern|internship|volontaire|volunteer|consultant|bourse|tender)\b/.test(clean(x.title)))return {state:"TYPE"};
 if(!["fr","en"].includes(x.lang)||!x.sector?.trim()||!x.title?.trim())return {state:"REVIEW"};
 // URL keys are only for source-level reconciliation. Employer requisition and rights remain separate.
 return {state:"RIGHTS_REVIEW",region,ref:x.source+":"+ref.toLowerCase(),lang:x.lang,sector:x.sector};
}
export function uniqueKey(issuer,req){
 if(!issuer||!req||![issuer,req].every(x=>/^[\w.-]{1,128}$/.test(x)))return null;
 return createHash("sha256").update(JSON.stringify([issuer.toLowerCase(),req.toLowerCase()])).digest("hex");
}
export function pages(source,page,limit=2){
 if(!Number.isSafeInteger(page)||page<1||page>9999||!Number.isSafeInteger(limit)||limit<1||limit>3)return [];
 const origin=source==="fne"?"https://fnecm.org/offres":source==="minajobs"?"https://cm.minajobs.net/emplois":null;
 if(!origin)return [];
 return Array.from({length:Math.min(10000-page,limit)},(_,i)=>origin+(page+i===1?"":"?page="+(page+i)));
}
