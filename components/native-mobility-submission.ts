"use client";
import {CAMEROON_CITIES} from "@/lib/cities";
import type {validateMobilityDraft} from "./native-b6-actions";
const idPattern=/^[A-Za-z0-9_-]{1,140}$/;
type Draft=NonNullable<ReturnType<typeof validateMobilityDraft>>;
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const rows=(v:unknown)=>Array.isArray(v)?v.map(obj):[];
// Same owner, accepted offer and exact draft identify the same submission across reloads.
export async function mobilitySubmissionId(owner:string,applicationId:string,draft:Draft){
 if(!idPattern.test(owner)||!idPattern.test(applicationId))throw Error("Session invalide.");
 const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(["jobly-mobility-submission-v1",owner,applicationId,draft.depart,draft.arrivee,draft.housing]))));
 bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
 const h=Array.from(bytes.slice(0,16),b=>b.toString(16).padStart(2,"0")).join("");
 return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20,32);
}
async function readRequest(id:string,applicationId:string,token:string,draft?:Draft){
 if(!idPattern.test(id)||!idPattern.test(applicationId))return "uncertain" as const;
 const r=await fetch("/api/mobility/request?requestId="+encodeURIComponent(id),{headers:{Authorization:"Bearer "+token},cache:"no-store",redirect:"error"});
 if(r.status===404)return "absent" as const;
 if(!r.ok)return "uncertain" as const;
 const d=obj(await r.json()),request=obj(d.request),decision=obj(d.decision),categories=new Set(rows(d.costs).map(x=>x.category));
 const complete=request.id===id&&request.applicationId===applicationId&&request.salarySource==="RECRUITER_OFFER"&&categories.has("TRANSPORT")&&categories.has("HOUSING")&&categories.has("INSTALLATION")&&typeof decision.id==="string"&&!!decision.id;
 const matches=!draft||(request.departCity===CAMEROON_CITIES[draft.depart].name&&request.arriveeCity===CAMEROON_CITIES[draft.arrivee].name&&request.housingType===draft.housing);
 return complete&&matches?"confirmed" as const:"uncertain" as const;
}
export async function verifyNativeMobilityRequest(id:string,applicationId:string,token:string){return (await readRequest(id,applicationId,token))==="confirmed";}
export async function submitNativeMobilityRequest(draft:Draft,applicationId:string,requestId:string,token:string,isCurrent:()=>Promise<boolean>){
 const headers={Authorization:"Bearer "+token,"Content-Type":"application/json"};
 if(!(await isCurrent()))return {state:"refused" as const};
 const before=await readRequest(requestId,applicationId,token,draft);
 if(before!=="absent")return {state:before};
 const offer=await fetch("/api/matches/last-accepted",{headers,cache:"no-store",redirect:"error"});
 if(!offer.ok)return {state:"refused" as const};
 const selected=obj(obj(await offer.json()).application);
 if(selected.id!==applicationId||!selected.recruiterJobId||!(await isCurrent()))return {state:"refused" as const};
 const r=await fetch("/api/mobility/request",{method:"POST",headers,cache:"no-store",redirect:"error",body:JSON.stringify({requestId,applicationId,departKey:draft.depart,arriveeKey:draft.arrivee,typeLocal:draft.housing})});
 if([400,401,403,404,422].includes(r.status))return {state:"refused" as const};
 if(r.status!==201&&r.status!==409)return {state:"uncertain" as const};
 if(r.status===201&&obj(obj(await r.json()).request).id!==requestId)return {state:"uncertain" as const};
 return {state:(await readRequest(requestId,applicationId,token,draft))==="confirmed"?"confirmed" as const:"uncertain" as const};
}
