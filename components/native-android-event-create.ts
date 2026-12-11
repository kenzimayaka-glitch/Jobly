"use client";
import {EVENT_DOMAINS,EVENT_MAX_DAYS} from "@/lib/events";
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const id=/^[A-Za-z0-9_-]{1,140}$/;
export function parseAndroidEvent(raw:string,now=Date.now()){
 try{
  if(raw.length>24000)return null;const d=obj(JSON.parse(raw));
  if(Object.keys(d).sort().join(",")!=="city,country,description,domain,endAt,mediaUrl,mode,organizerName,registrationMode,registrationUrl,rightsAccepted,safetyAccepted,startAt,subdomains,title,venue")return null;
  const field=(k:string,max:number)=>typeof d[k]==="string"&&(d[k] as string).length<=max&&!(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/.test(d[k] as string))?d[k] as string:null;
  const domain=field("domain",100),config=EVENT_DOMAINS.find(x=>x.value===domain);
  const title=field("title",180),description=field("description",12000);
  if(!config||!title||title.trim().length<4||!description||description.trim().length<20||!Array.isArray(d.subdomains)||d.subdomains.length>3||new Set(d.subdomains).size!==d.subdomains.length||d.subdomains.some(x=>typeof x!=="string"||!config.subs.some(s=>s===x)))return null;
  const startAt=field("startAt",24),endAt=field("endAt",24),stamp=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
  if(!startAt||!endAt||!stamp.test(startAt)||!stamp.test(endAt))return null;
  const start=Date.parse(startAt),end=Date.parse(endAt),days=Math.ceil((end-start)/86400000);
  if(!Number.isFinite(start)||!Number.isFinite(end)||new Date(start).toISOString()!==startAt||new Date(end).toISOString()!==endAt||end<=now||days<1||days>EVENT_MAX_DAYS)return null;
  const mode=field("mode",20),registrationMode=field("registrationMode",20),country=field("country",2);
  if(!mode||!["PHYSICAL","ONLINE","HYBRID"].includes(mode)||!registrationMode||!["EXTERNAL","INTERNAL","NONE"].includes(registrationMode)||!country||!/^[A-Z]{2}$/.test(country))return null;
  const city=field("city",120),venue=field("venue",300),organizerName=field("organizerName",180),registrationUrl=field("registrationUrl",2000),mediaUrl=field("mediaUrl",2000);
  if([city,venue,organizerName,registrationUrl,mediaUrl].some(v=>v===null)||d.rightsAccepted!==true||d.safetyAccepted!==true)return null;
  for(const v of [registrationUrl,mediaUrl])if(v){const u=new URL(v);if(!["https:","http:"].includes(u.protocol)||u.username||u.password)return null;}
  return {domain,subdomains:d.subdomains,title:title.trim(),description:description.trim(),startAt,endAt,mode,registrationMode,country,city,venue,organizerName,registrationUrl,mediaUrl,rightsAccepted:true,safetyAccepted:true,audience:[]};
 }catch{return null;}
}
export async function createAndroidEvent(draft:NonNullable<ReturnType<typeof parseAndroidEvent>>,token:string,current:()=>Promise<boolean>,signal:AbortSignal):Promise<{state:"confirmed";target:string}|{state:"refused"|"uncertain"}>{
 if(!await current())return {state:"refused"};
 const headers={Authorization:"Bearer "+token,"Content-Type":"application/json"};
 const response=await fetch("/api/events",{method:"POST",headers,body:JSON.stringify(draft),signal,cache:"no-store",redirect:"error"});
 if(!await current())return {state:"uncertain"};
 if(response.status!==201)return {state:response.status>=500||response.status===409?"uncertain":"refused"};
 const data=obj(await response.json()),eventId=data.eventId;
 if(typeof eventId!=="string"||!id.test(eventId))return {state:"uncertain"};
 const read=async(path:string)=>{const r=await fetch(path,{headers,signal,cache:"no-store",redirect:"error"});return r.ok?obj(await r.json()):null;};
 if(data.status==="PUBLISHED"){
  const after=await read("/api/events/"+eventId),event=obj(after?.event);
  if(event.id!==eventId||event.status!=="PUBLISHED"||event.title!==draft.title||!await current())return {state:"uncertain"};
  return {state:"confirmed",target:"/events/"+eventId};
 }
 const payment=obj(data.payment),paymentId=payment.id;
 if(data.status!=="PENDING_PAYMENT"||typeof paymentId!=="string"||!id.test(paymentId))return {state:"uncertain"};
 const after=await read("/api/events/payments/"+paymentId+"/manual"),p=obj(after?.payment),event=obj(after?.event);
 if(p.id!==paymentId||p.status!=="PENDING"||event.id!==eventId||after?.purpose!=="PUBLICATION"||!await current())return {state:"uncertain"};
 return {state:"confirmed",target:"/events/payment/"+paymentId};
}
