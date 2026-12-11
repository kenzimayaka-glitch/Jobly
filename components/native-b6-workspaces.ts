"use client";
export const partnerRoutes=["/partner","/partner/referral","/partner/payment","/partner/profile","/partner/settings"] as const;
export const institutionRoutes=["/institution","/institution/mobility"] as const;
export type WorkspaceRoute=typeof partnerRoutes[number]|typeof institutionRoutes[number];
export const workspaceRoute=(route:string):route is WorkspaceRoute=>[...partnerRoutes,...institutionRoutes].some(r=>r===route);
const obj=(x:unknown):Record<string,unknown>=>x&&typeof x==="object"&&!Array.isArray(x)?x as Record<string,unknown>:{};
const clean=(x:unknown,max:number)=>typeof x==="string"?x.replace(/[\x00-\x1f\x7f-\x9f]/g," ").trim().slice(0,max):"";
type Row={id:string;category:string;title:string;detail:string;href:string|null;memberCount:null;postCount:null};
export async function fetchWorkspaceCatalog(route:WorkspaceRoute,opts:RequestInit,lang:string,institutionId?:string){
 const en=lang==="en",label=(fr:string,eng:string)=>en?eng:fr;
 const rows:Row[]=[];
 const add=(id:string,title:string,detail:string,href:string|null=null,category="INFO")=>rows.push({id,title,detail,href,category,memberCount:null,postCount:null});
 const read=async(url:string)=>{const r=await fetch(url,{...opts,redirect:"error"});if(!r.ok)throw Error("workspace");return obj(await r.json());};
 const nav=(id:string,fr:string,eng:string,href:string)=>add(id,label(fr,eng),"",href,"NAV");
 const number=(id:string,fr:string,eng:string,x:unknown,suffix="")=>{if(typeof x!=="number"||!Number.isFinite(x)||x<0)throw Error("metric");add(id,label(fr,eng),String(x)+suffix);};
 let heading="",summary="";
 if(route.startsWith("/partner")){
  const payload=await read("/api/partner/native-referral"+(route==="/partner/referral"?"":"?view="+encodeURIComponent(route)));
  if(payload.route!==route)throw Error("route");
  if(route==="/partner/referral"){
   const code=payload.code,link=payload.link;
   if(typeof code!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(code)||typeof link!=="string"||link.length>512)throw Error("referral");
   const u=new URL(link);if(u.protocol!=="https:"||u.username||u.password||u.hash||u.pathname!=="/join"||u.search!=="?ref="+code)throw Error("referral");
   heading=label("Parrainage","Referrals");add("referral",code,link,null,"REFERRAL");
  }else{
   heading=route==="/partner/payment"?label("Paiements et commissions","Payments and commissions"):route==="/partner/profile"?label("Profil partenaire","Partner profile"):route==="/partner/settings"?label("Paramètres partenaire","Partner settings"):label("Espace partenaire","Partner workspace");
   const states:Record<string,string>={SUBMITTED:label("Dossier transmis, vérification humaine en attente","Submitted, human review pending"),PENDING:label("En attente","Pending"),REJECTED:label("Refusé","Rejected"),VERIFIED:label("Statut enregistré : vérifié","Recorded status: verified")};
   add("kyc",label("Statut KYC","KYC status"),states[String(payload.kyc)]||label("Indisponible","Unavailable"));
   add("payout",label("Opérateur enregistré","Recorded payment provider"),payload.payout==="ORANGE_MONEY"?"Orange Money":payload.payout==="MTN_MOMO"?"MTN MoMo":label("Non renseigné","Not set"));
   if(route==="/partner"||route==="/partner/payment"){
    const totals=obj(payload.totals);number("payable","À payer","Payable",totals.payable," XAF");number("paid","Déjà payé","Paid",totals.paid," XAF");number("pending","En attente","Pending",totals.pending," XAF");
   }
   summary=label("Consultation. Les modifications restent dans le parcours complet.","Read-only. Changes remain in the full workspace.");
   for(const [id,fr,eng,href] of [["home","Accueil","Home","/partner"],["ref","Parrainage","Referrals","/partner/referral"],["pay","Paiements","Payments","/partner/payment"],["profile","Profil","Profile","/partner/profile"],["settings","Paramètres","Settings","/partner/settings"],["kyc-link","Vérification KYC","KYC verification","/partner/kyc"]])if(href!==route)nav(id,fr,eng,href);
  }
 }else{
  if(institutionId&&!/^[A-Za-z0-9_-]{1,140}$/.test(institutionId))throw Error("scope");
  const data=await read("/api/institution/overview"+(institutionId?"?institutionId="+encodeURIComponent(institutionId):""));
  const institution=obj(data.institution),id=institution.id;
  if(typeof id!=="string"||!clean(institution.name,300)||(institutionId&&id!==institutionId)||!Array.isArray(data.institutions)||!data.institutions.some(x=>obj(x).id===id))throw Error("scope");
  heading=clean(institution.name,300);summary=label("Périmètre autorisé : "+heading,"Authorized scope: "+heading);
  const k=obj(data.kpis);
  if(route==="/institution"){
   for(const [key,fr,eng] of [["beneficiaries","Bénéficiaires rattachés","Linked beneficiaries"],["applications","Candidatures","Applications"],["journeys","Parcours","Journeys"],["programs","Programmes Mobility","Mobility programs"],["communications","Communications","Communications"]])number(key,fr,eng,k[key]);
   const perf=obj(data.performance);number("current","Candidatures sur 30 jours","Applications over 30 days",perf.currentApplications);number("previous","Période précédente","Previous period",perf.previousApplications);
   nav("mobility","Ouvrir Mobility","Open Mobility","/institution/mobility");
  }else{
   number("programs","Programmes Mobility","Mobility programs",k.programs);
   number("communications","Communications","Communications",k.communications);
   nav("home","Vue d’ensemble","Overview","/institution");
   summary+=label(" · Instruction et financement dans le parcours complet."," · Case review and funding in the full workspace.");
  }
 }
 return {route,rows,truncated:false,allowed:true,institutionsUnavailable:false,heading,summary};
}
