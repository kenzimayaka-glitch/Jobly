"use client";
const prefix="/bons-plans/mobility/partner/";
export const providerRoles:Record<string,string>={demandes:"HOUSING",dossiers:"FINANCE",trajets:"TRANSPORT",validations:"TRANSPORT"};
export const providerRoute=(route:string)=>Object.keys(providerRoles).some(k=>route===prefix+k);
const roleFor=(route:string)=>providerRoute(route)?providerRoles[route.slice(prefix.length)]:null;
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const relation=(v:unknown)=>obj(Array.isArray(v)?v[0]:v);
const clean=(v:unknown,max:number)=>typeof v==="string"?v.replace(/[\x00-\x1f\x7f-\x9f]/g," ").trim().slice(0,max):"";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const statuses=["PROPOSED","ACCEPTED","DECLINED","IN_PROGRESS","COMPLETED","CANCELLED"];
type ProviderRow={id:string;category:string;title:string;detail:string;href:null;memberCount:null;postCount:null};
export async function fetchProviderCatalog(route:string,opts:RequestInit){
 const role=roleFor(route);if(!role)throw Error("route");
 const profile=await fetch("/api/mobility/partner/me",opts);if(!profile.ok)throw Error("provider");
 const provider=obj(obj(await profile.json()).provider);
 if(provider.providerType!==role||provider.status!=="ACTIVE"||provider.kycStatus!=="VERIFIED")throw Error("provider gate");
 const r=await fetch("/api/mobility/partner/assignments",opts);if(!r.ok)throw Error("assignments");
 const payload=obj(await r.json());if(!Array.isArray(payload.assignments))throw Error("schema");
 const rows:ProviderRow[]=[];let truncated=false;
 for(const value of payload.assignments){
  const a=obj(value),s=relation(a.MobilityProviderService),request=relation(a.MobilityRequest);
  const serviceType=role==="FINANCE"?"FINANCING":role;
  if(s.serviceType!==serviceType){truncated=true;continue;}
  if(route.endsWith("/validations")&&a.status!=="IN_PROGRESS")continue;
  if(typeof a.id!=="string"||!uuid.test(a.id)||typeof a.status!=="string"||!statuses.includes(a.status)||rows.some(x=>x.id===a.id)||rows.length>=100){truncated=true;continue;}
  const amount=a.agreedAmount==null?"à confirmer":Number.isFinite(Number(a.agreedAmount))?Number(a.agreedAmount).toLocaleString("fr-FR")+" "+clean(a.currency,10):"à confirmer";
  const distance=typeof request.distanceKm==="number"&&Number.isFinite(request.distanceKm)?request.distanceKm+" km":"";
  rows.push({id:a.id,category:role+":"+a.status,title:clean(s.title,300)||"Service Mobility",detail:[clean(request.departCity,120)+" → "+clean(request.arriveeCity,120),distance,"Montant convenu : "+amount,"Dossier : "+clean(a.mobilityRequestId,140)].filter(Boolean).join(" · ").slice(0,1000),href:null,memberCount:null,postCount:null});
 }
 const headings:Record<string,string>={demandes:"Demandes de service",dossiers:"Dossiers affectés",trajets:"Trajets et prestations",validations:"Validations de trajet"};
 return {route,rows,truncated,allowed:true,institutionsUnavailable:false,heading:headings[route.slice(prefix.length)],summary:clean(provider.displayName,300)||"Mobility Partner"};
}
const transitions:Record<string,string[]>={PROPOSED:["ACCEPTED","DECLINED"],ACCEPTED:["IN_PROGRESS"],IN_PROGRESS:["COMPLETED"]};
export function providerAction(route:string,value:string,snapshot:{allowed:boolean;rows:{id:string;category:string}[]}){
 try{
  const role=roleFor(route);if(!role||!snapshot.allowed||value.length>500)return null;
  const v=obj(JSON.parse(value));const id=v.id;if(typeof id!=="string"||!uuid.test(id))return null;
  const row=snapshot.rows.find(x=>x.id===id);if(!row)return null;const [type,status]=row.category.split(":");if(type!==role)return null;
  if(v.kind==="transition"&&!route.endsWith("/validations")&&Object.keys(v).sort().join(",")==="id,kind,status"&&typeof v.status==="string"&&transitions[status]?.includes(v.status))return {method:"PATCH" as const,id,status:v.status,body:{assignmentId:id,status:v.status}};
  if(v.kind==="consume"&&Object.keys(v).sort().join(",")==="id,kind,passCode"&&status==="IN_PROGRESS"&&["TRANSPORT","HOUSING"].includes(type)&&typeof v.passCode==="string"&&/^JOBLY-MOB-[0-9a-f]{32}$/.test(v.passCode))return {method:"POST" as const,id,body:{assignmentId:id,passCode:v.passCode}};
  return null;
 }catch{return null;}
}
export async function sendProviderAction(req:NonNullable<ReturnType<typeof providerAction>>,token:string){
 const headers={Authorization:"Bearer "+token,"Content-Type":"application/json"};
 const response=await fetch("/api/mobility/partner/assignments",{method:req.method,headers,cache:"no-store",body:JSON.stringify(req.body)});
 const body=obj(await response.json().catch(()=>null));
 if(!response.ok)return {ok:false,uncertain:response.status>=500};
 if(req.method==="POST"){
  const usage=obj(body.usage);const ok=typeof usage.reused==="boolean"&&typeof usage.remaining==="number"&&Number.isInteger(usage.remaining)&&usage.remaining>=0;
  return {ok,uncertain:!ok,remaining:ok?usage.remaining as number:undefined,reused:ok?usage.reused as boolean:undefined};
 }
 const r=await fetch("/api/mobility/partner/assignments",{headers,cache:"no-store"});if(!r.ok)return {ok:false,uncertain:true};
 const data=obj(await r.json());const ok=Array.isArray(data.assignments)&&data.assignments.some(v=>{const a=obj(v);return a.id===req.id&&a.status===req.status;});
 return {ok,uncertain:!ok};
}
