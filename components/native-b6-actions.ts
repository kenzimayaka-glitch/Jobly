"use client";
import QRCode from "qrcode";
import {passUrl} from "@/lib/site";
import {EVENT_DOMAINS} from "@/lib/events";
import {MOBILITY_STEPS} from "@/lib/mobility";
import {CAMEROON_CITIES,type CameroonCityKey} from "@/lib/cities";
type Row={id:string;category:string;title:string;detail:string;href:null;memberCount:number|null;postCount:number|null;reacted?:boolean;saved?:boolean};
const idPattern=/^[A-Za-z0-9_-]{1,140}$/;
const clean=(v:unknown,max=1000)=>typeof v==="string"?v.replace(/[\x00-\x1f\x7f-\x9f]/g," ").trim().slice(0,max):"";
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const rows=(v:unknown)=>Array.isArray(v)?v.map(obj):[];
const finite=(v:unknown)=>v!==null&&v!==undefined&&v!==""&&Number.isFinite(Number(v))?Number(v):null;
const money=(v:unknown,c:unknown)=>{const n=finite(v);return n===null?"—":n.toLocaleString("fr-FR")+" "+clean(c,10);};
export const mobilityPrefix="/bons-plans/mobility/talent/";
export const nativeExtraRoute=(route:string)=>route==="/events/create"||route==="/bons-plans/mobility"||["status","programs","pass","request"].some(x=>route===mobilityPrefix+x);
export async function fetchNativeExtra(route:string,opts:RequestInit,page?:number){
 const result:{route:string;rows:Row[];truncated:boolean;allowed:boolean;institutionsUnavailable:boolean;heading:string;summary:string;qr?:string[];passState?:"LOCKED"|"READY"|"EXHAUSTED"|"UNAVAILABLE";passCode?:string;passUsages?:number;providerPage?:{page:number;hasPrevious:boolean;hasNext:boolean}}={route,rows:[],truncated:false,allowed:true,institutionsUnavailable:false,heading:"",summary:""};
 const add=(id:string,category:string,title:string,detail:string)=>{if(!idPattern.test(id)||!title||result.rows.some(x=>x.id===id)||result.rows.length>=100){result.truncated=true;return;}result.rows.push({id,category,title:clean(title,300),detail:clean(detail),href:null,memberCount:null,postCount:null});};
 if(route==="/events/create"){result.heading="Créer un événement";result.summary="Préparation du brouillon. La publication exige une validation explicite dans le formulaire complet.";for(const d of EVENT_DOMAINS)add(d.value,"DOMAIN",d.label,"");return {snapshot:result,requestId:null};}
 if(route==="/bons-plans/mobility"||route===mobilityPrefix+"request"){
  const request=route===mobilityPrefix+"request";
  result.heading=request?"Ma demande Mobility":"Estimer ma mobilité";
  for(const [id,city] of Object.entries(CAMEROON_CITIES))add(id,"CITY",city.name,JSON.stringify({lat:city.lat,lng:city.lng}));
  if(request){
   const r=await fetch("/api/matches/last-accepted",opts);if(!r.ok)throw Error("offer unavailable");
   const item=obj(obj(await r.json()).application);
   if(typeof item.id!=="string"||!idPattern.test(item.id)||!item.recruiterJobId){result.allowed=false;result.summary="Aucune offre recruteur acceptée avec salaire approuvé.";return {snapshot:result,requestId:null};}
   const job=obj(Array.isArray(item.RecruiterJob)?item.RecruiterJob[0]:item.RecruiterJob);
   result.summary="Offre recruteur vérifiée. Destination : "+(clean(job.location,120)||"à confirmer")+". Le salaire est déterminé par l'offre, jamais par le Talent.";
   add(item.id,"OFFER",clean(job.companyName,180)||"Offre recruteur",clean(job.location,120));
   return {snapshot:result,requestId:null};
  }
  result.summary="Simulation indicative : ni éligibilité, ni financement confirmé.";
  return {snapshot:result,requestId:null};
 }
 if(route===mobilityPrefix+"pass"){
  result.heading="Mon Mobility Pass";
  try{
   const r=await fetch("/api/mobility/pass",opts);if(!r.ok)throw Error("pass");
   const body=obj(await r.json());
   if(!Object.hasOwn(body,"pass"))throw Error("pass schema");
   if(body.pass===null){result.allowed=false;result.passState="LOCKED";return {snapshot:result,requestId:null};}
   const p=obj(body.pass);
   if(typeof p.passCode!=="string"||!/^JOBLY-MOB-[0-9a-f]{32}$/.test(p.passCode)||typeof p.passUsages!=="number"||!Number.isSafeInteger(p.passUsages)||p.passUsages<0||p.passUsages>2147483647)throw Error("pass invalid");
   if(p.passUsages>0){const m=QRCode.create(passUrl(p.passCode),{errorCorrectionLevel:"M"}).modules;result.qr=Array.from({length:m.size},(_,r)=>Array.from({length:m.size},(_,c)=>m.get(r,c)?"1":"0").join(""));result.passState="READY";result.passCode=p.passCode;result.passUsages=p.passUsages;}
   else{result.allowed=false;result.passState="EXHAUSTED";result.passUsages=0;}
  }catch{result.allowed=false;result.passState="UNAVAILABLE";delete result.qr;delete result.passCode;delete result.passUsages;}
  return {snapshot:result,requestId:null};
 }
 result.heading=route.endsWith("/programs")?"Programmes Mobility":"Suivi Mobility";
 // The legacy device value is only an untrusted lookup hint; all displayed data comes from owner-scoped GET.
 let requestId:unknown;try{requestId=JSON.parse(localStorage.getItem("jobly-mobility-request")||"null")?.id;}catch{}
 if(typeof requestId!=="string"||!idPattern.test(requestId)){result.allowed=false;result.summary="Aucun dossier sélectionné. Ouvrez une demande pour continuer.";return {snapshot:result,requestId:null};}
 const r=await fetch("/api/mobility/request?requestId="+encodeURIComponent(requestId),opts);if(!r.ok)throw Error("request unavailable");
 const body=obj(await r.json()),request=obj(body.request);if(request.id!==requestId)throw Error("identity");
 const eligible=request.eligibilityStatus==="ELIGIBLE"&&Number(request.eligibilityThresholdPercent)===50&&request.recruiterGuaranteed===true&&!!request.recruiterGuaranteeId;
 result.summary=[clean(request.departCity,120)+" → "+clean(request.arriveeCity,120),"Éligibilité : "+clean(request.eligibilityStatus,80),"Garantie recruteur : "+(request.recruiterGuaranteed===true?"acceptée":"en attente"),"Charge / seuil : "+(finite(request.eligibilityBurdenPercent)??"—")+" % / "+(finite(request.eligibilityThresholdPercent)??"—")+" %"].join(" · ");
 if(route.endsWith("/programs")){
  const p=await fetch("/api/mobility/programs"+(page===undefined?"":"?nativePage="+page),opts);if(!p.ok)throw Error("programs unavailable");
  const payload=obj(await p.json());if(!Array.isArray(payload.programs))throw Error("programs schema");
  if(page!==undefined){const meta=obj(payload.pagination);if(meta.page!==page||typeof meta.hasPrevious!=="boolean"||typeof meta.hasNext!=="boolean"||meta.hasPrevious!==(page>1)||payload.programs.length>50)throw Error("program page");result.providerPage={page,hasPrevious:meta.hasPrevious,hasNext:meta.hasNext};}
  result.summary+=" · Seuls les programmes à engagement vérifié sont affichés. "+(eligible?"Candidature possible.":"Éligibilité et garantie recruteur requises.");
  for(const v of rows(payload.programs)){
   const id=clean(v.id,140);const existing=rows(body.programApplications).find(a=>a.programId===id);
   add(id,existing?"APPLIED":eligible?"AVAILABLE":"LOCKED",clean(v.name,300),[clean(v.code,60),"Engagement vérifié",clean(v.description,600),"Budget : "+money(v.budgetTotal,v.currency),"Capacité : "+(finite(v.capacity)??"—"),existing?"Candidature : "+clean(existing.status,80):"Le dépôt ne vaut pas approbation."].join(" · "));
  }
 }else{
  const reason=clean(request.eligibilityReason,700);if(reason)result.summary+=" · "+reason;
  for(const [id,name,lat,lng] of [["route-depart",request.departCity,request.departLat,request.departLng],["route-arrivee",request.arriveeCity,request.arriveeLat,request.arriveeLng]] as const){if(typeof name==="string"&&typeof lat==="number"&&Number.isFinite(lat)&&Math.abs(lat)<=90&&typeof lng==="number"&&Number.isFinite(lng)&&Math.abs(lng)<=180)add(id,"ROUTE_POINT",name,JSON.stringify({lat,lng}));}
  const step=finite(request.currentStep);
  for(const [i,s] of MOBILITY_STEPS.entries())add("step-"+i,step!==null&&i+1<=step?"DONE":"STEP",String(s),"");
  if(!Array.isArray(body.repaymentPlans))throw Error("repayment schema");
  for(const p of rows(body.repaymentPlans)){
   const id=clean(p.id,100),total=finite(p.totalAmount),paid=finite(p.paidAmount),amount=finite(p.installmentAmount),count=finite(p.installmentCount),currency=clean(p.currency,3);
   if(!idPattern.test(id)||total===null||paid===null||amount===null||count===null||!Number.isSafeInteger(count)||count<1||count>120||total<0||paid<0||amount<0||!Number.isSafeInteger(Math.round(total*100))||!/^[A-Z]{3}$/.test(currency)||amount*(count-1)>total)throw Error("repayment schema");
   const last=total-amount*(count-1);
   add("plan-"+id,"REPAYMENT","Avance remboursable",[money(total,currency),count+" mois",clean(p.status,80),"Solde vérifié : "+money(Math.max(0,total-paid),currency),p.startAt?"Début : "+clean(p.startAt,100):"Dates contractuelles à confirmer"].join(" · "));
   // Group installments to avoid silently truncating a long detail string.
   for(let start=0;start<count;start+=12){
    const installments=Array.from({length:Math.min(12,count-start)},(_,j)=>{const i=start+j;return "M"+(i+1)+" : "+money(i===count-1?last:amount,currency);});
    add("plan-"+id+"-m"+(start+1),"REPAYMENT","Échéancier",installments.join(" · "));
   }
  }
 }
 return {snapshot:result,requestId};
}
export function validateEventDraft(value:string){
 try{if(value.length>24000)return null;const d=obj(JSON.parse(value));if(Object.keys(d).some(k=>!["domain","title","description","mode","city","organizerName","registrationUrl"].includes(k)))return null;
  if(typeof d.domain!=="string"||!EVENT_DOMAINS.some(x=>x.value===d.domain)||typeof d.title!=="string"||d.title.trim().length<4||d.title.length>180||typeof d.description!=="string"||d.description.trim().length<20||d.description.length>12000||!["PHYSICAL","ONLINE","HYBRID"].includes(String(d.mode)))return null;
  for(const [k,max] of [["city",120],["organizerName",180],["registrationUrl",2000]] as const){const field=d[k];if(typeof field!=="string"||field.length>max)return null;}
  return {domain:d.domain,title:d.title,description:d.description,mode:d.mode,city:d.city,organizerName:d.organizerName,registrationUrl:d.registrationUrl};
 }catch{return null;}
}
export function socialRequest(route:string,value:string,snapshot:{allowed:boolean;membership?:string;rows:{id:string;category:string;reacted?:boolean;saved?:boolean}[]},requestId:string|null){
 try{if(value.length>5000||!snapshot.allowed)return null;const a=obj(JSON.parse(value));if(Object.keys(a).some(k=>!["id","kind","content","reason"].includes(k)))return null;
  const id=a.id,kind=a.kind;if(typeof id!=="string"||!idPattern.test(id))return null;const row=snapshot.rows.find(x=>x.id===id);if(!row)return null;
  const community=/^\/communities\/([A-Za-z0-9_-]{1,140})$/.exec(route),member=!!community&&snapshot.membership==="MEMBER"&&row.category==="POST",deal=route==="/bons-plans";
  const base=member?"/api/community/"+community![1]+"/posts/"+id:deal?"/api/bon-plans/"+id:null;
  if(kind==="apply"&&route===mobilityPrefix+"programs"&&row.category==="AVAILABLE"&&requestId&&idPattern.test(requestId)&&!a.content&&!a.reason)return {url:"/api/mobility/program-applications",body:{requestId,programId:id},kind,id,requestId};
  if(!base)return null;
  if(kind==="react"&&member&&typeof row.reacted==="boolean"&&!a.content&&!a.reason)return {url:base+"/reactions",body:null,kind,id};
  if((kind==="like"||kind==="save")&&deal&&typeof (kind==="like"?row.reacted:row.saved)==="boolean"&&!a.content&&!a.reason)return {url:base+"/interactions",body:{type:kind==="like"?"LIKE":"SAVE"},kind,id};
  if(kind==="comment"&&typeof a.content==="string"&&a.content.trim()&&a.content.length<=1000&&!/[\x00-\x08\x0b-\x1f\x7f-\x9f]/.test(a.content)&&!a.reason)return {url:base+"/comments",body:{content:a.content.trim()},kind,id};
  if(kind==="report"&&member&&typeof a.reason==="string"&&["HARASSMENT","HATE","SPAM","SCAM","MISINFORMATION","ILLEGAL","PRIVACY","OTHER"].includes(a.reason)&&!a.content)return {url:base+"/report",body:{reason:a.reason},kind,id};
  return null;
 }catch{return null;}
}
export async function sendSocial(req:NonNullable<ReturnType<typeof socialRequest>>,token:string){
 const r=await fetch(req.url,{method:"POST",cache:"no-store",headers:{Authorization:"Bearer "+token,...(req.body?{"Content-Type":"application/json"}:{})},...(req.body?{body:JSON.stringify(req.body)}:{})});
 const data=obj(await r.json().catch(()=>null));if(!r.ok)return {ok:false,uncertain:r.status>=500};
 const confirmed=req.kind==="comment"?obj(data.comment):req.kind==="report"?obj(data.report):req.kind==="apply"?obj(data.application):null;
 const ok=confirmed?typeof confirmed.id==="string"&&idPattern.test(confirmed.id)&&(req.kind==="comment"?(confirmed.postId===req.id||confirmed.bonPlanId===req.id):req.kind==="apply"?confirmed.programId===req.id&&confirmed.mobilityRequestId===req.requestId&&confirmed.status==="PENDING":confirmed.status==="OPEN"):typeof data.active==="boolean";
 return {ok,uncertain:!ok};
}

export function validateMobilityDraft(value:string){
 try{if(value.length>500)return null;const d=obj(JSON.parse(value));if(Object.keys(d).sort().join(",")!=="arrivee,depart,housing")return null;
  if(typeof d.depart!=="string"||!Object.prototype.hasOwnProperty.call(CAMEROON_CITIES,d.depart)||typeof d.arrivee!=="string"||!Object.prototype.hasOwnProperty.call(CAMEROON_CITIES,d.arrivee)||typeof d.housing!=="string"||!["CHAMBRE","STUDIO","APPART"].includes(d.housing))return null;
  return {depart:d.depart as CameroonCityKey,arrivee:d.arrivee as CameroonCityKey,housing:d.housing};
 }catch{return null;}
}

// A native submission uses the existing canonical server contract. Read-after-write is
// mandatory; a missing response is uncertain, not permission to repeat a POST.
export const nativeMobilityAttemptKey=(owner:string)=>"jobly-native-mobility-pending:"+owner;
export async function verifyNativeMobilityRequest(id:string,applicationId:string,token:string){
 if(!idPattern.test(id)||!idPattern.test(applicationId))return false;
 const r=await fetch("/api/mobility/request?requestId="+encodeURIComponent(id),{headers:{Authorization:"Bearer "+token},cache:"no-store",redirect:"error"});
 if(!r.ok)return false;
 const d=obj(await r.json()),request=obj(d.request),decision=obj(d.decision);
 const categories=new Set(rows(d.costs).map(x=>x.category));
 return request.id===id&&request.applicationId===applicationId&&request.salarySource==="RECRUITER_OFFER"&&categories.has("TRANSPORT")&&categories.has("HOUSING")&&categories.has("INSTALLATION")&&typeof decision.id==="string"&&!!decision.id;
}
export async function submitNativeMobilityRequest(draft:NonNullable<ReturnType<typeof validateMobilityDraft>>,applicationId:string,requestId:string,token:string,isCurrent:()=>Promise<boolean>){
 const headers={Authorization:"Bearer "+token,"Content-Type":"application/json"};
 const offer=await fetch("/api/matches/last-accepted",{headers,cache:"no-store",redirect:"error"});
 if(!offer.ok)return {state:"refused" as const};
 const selected=obj(obj(await offer.json()).application);
 if(selected.id!==applicationId||!selected.recruiterJobId||!(await isCurrent()))return {state:"refused" as const};
 const r=await fetch("/api/mobility/request",{method:"POST",headers,cache:"no-store",redirect:"error",body:JSON.stringify({requestId,applicationId,departKey:draft.depart,arriveeKey:draft.arrivee,typeLocal:draft.housing})});
 if([400,401,403,404,422].includes(r.status))return {state:"refused" as const};
 if(r.status!==201)return {state:"uncertain" as const};
 const data=obj(await r.json());
 if(obj(data.request).id!==requestId||!(await verifyNativeMobilityRequest(requestId,applicationId,token)))return {state:"uncertain" as const};
 return {state:"confirmed" as const};
}
