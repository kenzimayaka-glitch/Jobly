"use client";
const prefix="/bons-plans/mobility/partner/";
export const providerRoles:Record<string,string>={demandes:"HOUSING",dossiers:"FINANCE",trajets:"TRANSPORT",validations:"TRANSPORT"};
export const providerServiceRoles:Record<string,string>={logements:"HOUSING",financements:"FINANCE"};
export const providerWorkspaceRoute=(route:string)=>["dashboard","rapports","logements","financements"].some(k=>route===prefix+k);
export const providerRoute=(route:string)=>Object.keys(providerRoles).some(k=>route===prefix+k)||providerWorkspaceRoute(route);
const roleFor=(route:string)=>providerRoles[route.slice(prefix.length)]||providerServiceRoles[route.slice(prefix.length)]||null;
export function providerNavigationAllowed(route:string,target:string,expectedRole:string,provider:unknown):boolean{
 const p=obj(provider);
 if(!providerRoute(route)||!providerRoute(target)||target===route||!["FINANCE","HOUSING","TRANSPORT"].includes(expectedRole)||p.providerType!==expectedRole||p.status!=="ACTIVE"||p.kycStatus!=="VERIFIED")return false;
 const from=roleFor(route),to=roleFor(target);
 return (!from||from===expectedRole)&&(!to||to===expectedRole);
}
export async function verifyProviderNavigation(route:string,target:string,expectedRole:string,opts:RequestInit):Promise<boolean>{
 const r=await fetch("/api/mobility/partner/me",{...opts,cache:"no-store"});
 return r.ok&&providerNavigationAllowed(route,target,expectedRole,obj(await r.json()).provider);
}
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const relation=(v:unknown)=>obj(Array.isArray(v)?v[0]:v);
const clean=(v:unknown,max:number)=>typeof v==="string"?v.replace(/[\x00-\x1f\x7f-\x9f]/g," ").trim().slice(0,max):"";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const statuses=["PROPOSED","ACCEPTED","DECLINED","IN_PROGRESS","COMPLETED","CANCELLED"];
type ProviderRow={id:string;category:string;title:string;detail:string;href:string|null;memberCount:null;postCount:null};
export type NativeProviderPage={page:number;hasPrevious:boolean;hasNext:boolean};
function parsePage(payload:Record<string,unknown>,page:number,list:unknown[]):NativeProviderPage{
 const p=obj(payload.pagination);if(p.page!==page||typeof p.hasPrevious!=="boolean"||typeof p.hasNext!=="boolean"||p.hasPrevious!==(page>1)||list.length>50||p.hasNext&&list.length!==50)throw Error("page");
 return {page,hasPrevious:p.hasPrevious,hasNext:p.hasNext};
}
export async function fetchProviderCatalog(route:string,opts:RequestInit,page?:number,onboarding=false){
 if(page!==undefined&&(!Number.isInteger(page)||page<1||page>99999))throw Error("page");
 if(!providerRoute(route))throw Error("route");
 const expectedRole=roleFor(route);
 const profile=await fetch("/api/mobility/partner/me",opts);if(!profile.ok)throw Error("provider");
 const profilePayload=obj(await profile.json()),provider=obj(profilePayload.provider);
 if(onboarding&&route===prefix+"dashboard"){
  const rows:ProviderRow[]=[];const add=(id:string,category:string,title:string,detail:string)=>rows.push({id,category,title,detail,href:null,memberCount:null,postCount:null});
  if(profilePayload.provider===null){if(profilePayload.termsVersion!=="JOBLY-MOBILITY-PROVIDER-2026-11-05-v1")throw Error("terms");add("provider-register","PROVIDER_REGISTER","Inscription prestataire",String(profilePayload.termsVersion));}
  else{add("provider-status","INFO","Statut du dossier",clean(provider.status,100));add("provider-kyc","INFO","Vérification KYC",clean(provider.kycStatus,100));}
  return {route,rows,truncated:false,allowed:true,institutionsUnavailable:false,heading:"Espace prestataire Mobility",summary:"Inscription et suivi. Aucun accès aux opérations avant vérification et activation."};
 }
 const role=provider.providerType;
 if(typeof role!=="string"||!["FINANCE","HOUSING","TRANSPORT"].includes(role)||(expectedRole&&role!==expectedRole)||provider.status!=="ACTIVE"||provider.kycStatus!=="VERIFIED")throw Error("provider gate");
 if(providerWorkspaceRoute(route))return fetchProviderWorkspace(route,opts,role,provider,page);
 const r=await fetch("/api/mobility/partner/assignments"+(page===undefined?"":"?nativePage="+page+(route.endsWith("/validations")?"&validation=1":"")),opts);if(!r.ok)throw Error("assignments");
 const payload=obj(await r.json());if(!Array.isArray(payload.assignments))throw Error("schema");
 const providerPage=page===undefined?undefined:parsePage(payload,page,payload.assignments);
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
 return {route,rows,truncated,allowed:true,institutionsUnavailable:false,heading:headings[route.slice(prefix.length)],summary:clean(provider.displayName,300)||"Mobility Partner",...(providerPage?{providerPage}:{})};
}
const transitions:Record<string,string[]>={PROPOSED:["ACCEPTED","DECLINED"],ACCEPTED:["IN_PROGRESS"],IN_PROGRESS:["COMPLETED"]};
export function providerAction(route:string,value:string,snapshot:{allowed:boolean;rows:{id:string;category:string}[]}){
 try{
  const role=roleFor(route);if(!role||providerWorkspaceRoute(route)||!snapshot.allowed||value.length>500)return null;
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
 const confirmed=obj(body.assignment);if(confirmed.id===req.id&&confirmed.status===req.status)return {ok:true,uncertain:false};
 const r=await fetch("/api/mobility/partner/assignments",{headers,cache:"no-store"});if(!r.ok)return {ok:false,uncertain:true};
 const data=obj(await r.json());const ok=Array.isArray(data.assignments)&&data.assignments.some(v=>{const a=obj(v);return a.id===req.id&&a.status===req.status;});
 return {ok,uncertain:!ok};
}

async function fetchProviderWorkspace(route:string,opts:RequestInit,role:string,provider:Record<string,unknown>,page?:number){
 const rows:ProviderRow[]=[];let truncated=false;let providerPage:NativeProviderPage|undefined;
 const add=(id:string,category:string,title:string,detail:string,href:string|null=null)=>{
  if(!id||!title||rows.some(x=>x.id===id)||rows.length>=100){truncated=true;return;}
  rows.push({id,category,title:clean(title,300),detail:clean(detail,1000),href,memberCount:null,postCount:null});
 };
 const summary=clean(provider.displayName,300)||"Mobility Partner";
 let heading="";
 if(route===prefix+"dashboard"){
  heading="Espace prestataire Mobility";
  add("profile","PROFILE",clean(provider.legalName,300)||summary,[clean(provider.city,120),"KYC : vérifié","Compte actif"].join(" · "));
  const r=await fetch("/api/mobility/partner/services",opts);if(!r.ok)throw Error("services");
  const services=obj(await r.json()).services;if(!Array.isArray(services))throw Error("schema");
  add("services","METRIC","Services enregistrés",String(services.length));
  const paths=role==="FINANCE"?["dossiers","financements","rapports"]:role==="HOUSING"?["demandes","logements","rapports"]:["trajets","validations","rapports"];
  const names:Record<string,string>={dossiers:"Dossiers",financements:"Financements",rapports:"Rapports",demandes:"Demandes",logements:"Logements",trajets:"Trajets",validations:"Validations"};
  for(const path of paths)add(path,"NAV",names[path],"",prefix+path);
 }else if(route===prefix+"rapports"){
  heading="Rapports de service";
  if(page!==undefined){
   const r=await fetch("/api/mobility/partner/reports?format=json&nativePage="+page,opts);if(!r.ok)throw Error("reports");
   const payload=obj(await r.json());if(!Array.isArray(payload.rows))throw Error("schema");providerPage=parsePage(payload,page,payload.rows);
   for(const v of payload.rows){const x=obj(v);if(typeof x.id!=="string"||!uuid.test(x.id)){truncated=true;continue;}add(x.id,"REPORT",clean(x.departCity,120)+" → "+clean(x.arriveeCity,120),["Coût : "+(x.costTotal==null?"—":String(x.costTotal)+" XAF"),"Éligibilité : "+clean(x.eligibilityStatus,80),"Charge : "+String(x.eligibilityBurdenPercent??"—")+" %","Statut : "+clean(x.status,80)].join(" · "));}
  }else{
  // The reports API aggregates multiple roles. Restrict this provider view to its own non-revoked assignments.
  const a=await fetch("/api/mobility/partner/assignments",opts);if(!a.ok)throw Error("assignments");
  const assignments=obj(await a.json()).assignments;if(!Array.isArray(assignments))throw Error("schema");
  const ids=new Set(assignments.map(obj).filter(x=>!["DECLINED","CANCELLED"].includes(String(x.status))&&relation(x.MobilityProviderService).serviceType===(role==="FINANCE"?"FINANCING":role)).map(x=>x.mobilityRequestId));
  if(ids.size){
   const r=await fetch("/api/mobility/partner/reports?format=json",opts);if(!r.ok)throw Error("reports");
   const data=obj(await r.json()).rows;if(!Array.isArray(data))throw Error("schema");
   for(const v of data){const x=obj(v);if(typeof x.id!=="string"||!uuid.test(x.id)||!ids.has(x.id))continue;
    add(x.id,"REPORT",clean(x.departCity,120)+" → "+clean(x.arriveeCity,120),["Coût : "+(x.costTotal==null?"—":String(x.costTotal)+" XAF"),"Éligibilité : "+clean(x.eligibilityStatus,80),"Charge : "+String(x.eligibilityBurdenPercent??"—")+" %","Statut : "+clean(x.status,80)].join(" · "));
   }
  }
  }
 }else{
  heading=role==="FINANCE"?"Services de financement":"Catalogue logement et hébergement";
  const r=await fetch("/api/mobility/partner/services"+(page===undefined?"":"?nativePage="+page),opts);if(!r.ok)throw Error("services");
  const payload=obj(await r.json()),data=payload.services;if(!Array.isArray(data))throw Error("schema");if(page!==undefined)providerPage=parsePage(payload,page,data);
  for(const v of data){const x=obj(v);if(typeof x.id!=="string"||!uuid.test(x.id)||x.serviceType!==(role==="FINANCE"?"FINANCING":role)){truncated=true;continue;}
   add(x.id,"SERVICE",clean(x.title,300),[clean(x.city,120),clean(x.status,80),x.priceAmount==null?"Sur devis":String(x.priceAmount)+" XAF",clean(x.description,600)].join(" · "));
  }
 }
 return {route,rows,truncated,allowed:true,institutionsUnavailable:false,heading,summary,providerRole:role,...(providerPage?{providerPage}:{})};
}
export function providerServiceDraft(route:string,value:string){
 try{if(!["logements","financements"].some(k=>route===prefix+k)||value.length>5000)return null;
  const v=obj(JSON.parse(value));if(Object.keys(v).sort().join(",")!=="city,description,priceAmount,title")return null;
  if(typeof v.title!=="string"||!v.title.trim()||v.title.length>180||typeof v.city!=="string"||!v.city.trim()||v.city.length>120||typeof v.description!=="string"||v.description.length>2000)return null;
  if(v.priceAmount!==null&&(typeof v.priceAmount!=="number"||!Number.isFinite(v.priceAmount)||v.priceAmount<0||v.priceAmount>Number.MAX_SAFE_INTEGER))return null;
  return {title:v.title.trim(),city:v.city.trim(),description:v.description.trim(),priceAmount:v.priceAmount,currency:"XAF"};
 }catch{return null;}
}
export async function publishProviderService(route:string,draft:NonNullable<ReturnType<typeof providerServiceDraft>>,token:string){
 const role=roleFor(route);if(!role)return {ok:false,uncertain:false};
 const headers={Authorization:"Bearer "+token,"Content-Type":"application/json"};
 const profile=await fetch("/api/mobility/partner/me",{headers,cache:"no-store"});if(!profile.ok)return {ok:false,uncertain:false};
 const provider=obj(obj(await profile.json()).provider);
 if(provider.providerType!==role||provider.status!=="ACTIVE"||provider.kycStatus!=="VERIFIED")return {ok:false,uncertain:false};
 const r=await fetch("/api/mobility/partner/services",{method:"POST",headers,cache:"no-store",body:JSON.stringify(draft)});
 const s=obj(obj(await r.json().catch(()=>null)).service);
 if(!r.ok)return {ok:false,uncertain:r.status>=500};
 const ok=typeof s.id==="string"&&uuid.test(s.id)&&s.serviceType===(role==="FINANCE"?"FINANCING":role)&&s.title===draft.title&&s.city===draft.city&&s.status==="ACTIVE";
 return {ok,uncertain:!ok};
}
