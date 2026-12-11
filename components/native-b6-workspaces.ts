"use client";
export const partnerRoutes=["/partner","/partner/referral","/partner/payment","/partner/profile","/partner/settings"] as const;
export const institutionRoutes=["/institution","/institution/mobility"] as const;
export type WorkspaceRoute=typeof partnerRoutes[number]|typeof institutionRoutes[number];
export const workspaceRoute=(route:string):route is WorkspaceRoute=>[...partnerRoutes,...institutionRoutes].some(r=>r===route);
const obj=(x:unknown):Record<string,unknown>=>x&&typeof x==="object"&&!Array.isArray(x)?x as Record<string,unknown>:{};
const clean=(x:unknown,max:number)=>typeof x==="string"?x.replace(/[\x00-\x1f\x7f-\x9f]/g," ").trim().slice(0,max):"";
type Row={id:string;category:string;title:string;detail:string;href:string|null;memberCount:null;postCount:null};
export async function fetchWorkspaceCatalog(route:WorkspaceRoute,opts:RequestInit,lang:string,institutionId?:string,paymentPage=1,payoutNotice?:string){
 const en=lang==="en",label=(fr:string,eng:string)=>en?eng:fr;
 const rows:Row[]=[];
 let payoutDetails:{provider:string|null;phone:string|null}|undefined,commissionPage:{page:number;hasPrevious:boolean;hasNext:boolean}|undefined,referralKyc:string|undefined;
 const add=(id:string,title:string,detail:string,href:string|null=null,category="INFO")=>rows.push({id,title,detail,href,category,memberCount:null,postCount:null});
 const read=async(url:string)=>{const r=await fetch(url,{...opts,redirect:"error"});if(!r.ok)throw Error("workspace");return obj(await r.json());};
 const nav=(id:string,fr:string,eng:string,href:string)=>add(id,label(fr,eng),"",href,"NAV");
 const number=(id:string,fr:string,eng:string,x:unknown,suffix="")=>{if(typeof x!=="number"||!Number.isFinite(x)||x<0)throw Error("metric");add(id,label(fr,eng),String(x)+suffix);};
 let heading="",summary="";
 if(route.startsWith("/partner")){
  const payload=await read("/api/partner/native-referral"+(route==="/partner/referral"?"":"?view="+encodeURIComponent(route)+(route==="/partner/payment"?"&page="+paymentPage:"")));
  if(payload.route!==route)throw Error("route");
  if(route==="/partner/referral"){
   const code=payload.code,link=payload.link;
   if(typeof code!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(code)||typeof link!=="string"||link.length>512)throw Error("referral");
   const u=new URL(link);if(u.protocol!=="https:"||u.username||u.password||u.hash||u.pathname!=="/join"||u.search!=="?ref="+code)throw Error("referral");
   if(typeof payload.referralKyc!=="string"||!["PENDING","SUBMITTED","VERIFIED","REJECTED","UNAVAILABLE"].includes(payload.referralKyc)||payload.scanAvailable!==false)throw Error("referral");
   referralKyc=payload.referralKyc;heading=label("Parrainage","Referrals");add("referral",code,link,null,"REFERRAL");
  }else{
   heading=route==="/partner/payment"?label("Paiements et commissions","Payments and commissions"):route==="/partner/profile"?label("Profil partenaire","Partner profile"):route==="/partner/settings"?label("Paramètres partenaire","Partner settings"):label("Espace partenaire","Partner workspace");
   const states:Record<string,string>={SUBMITTED:label("Dossier transmis, vérification humaine en attente","Submitted, human review pending"),PENDING:label("En attente","Pending"),REJECTED:label("Refusé","Rejected"),VERIFIED:label("Statut enregistré : vérifié","Recorded status: verified")};
   add("kyc",label("Statut KYC","KYC status"),states[String(payload.kyc)]||label("Indisponible","Unavailable"));
   add("payout",label("Opérateur enregistré","Recorded payment provider"),payload.payout==="ORANGE_MONEY"?"Orange Money":payload.payout==="MTN_MOMO"?"MTN MoMo":label("Non renseigné","Not set"));
   if(route==="/partner"||route==="/partner/payment"){
    const totals=obj(payload.totals);number("payable","À payer","Payable",totals.payable," XAF");number("paid","Déjà payé","Paid",totals.paid," XAF");number("pending","En attente","Pending",totals.pending," XAF");
   }
   if(route==="/partner/profile"||route==="/partner/payment"){
    const d=obj(payload.payoutDetails);
    if(![null,"MTN_MOMO","ORANGE_MONEY"].includes(d.provider as string|null)||!(d.phone===null||typeof d.phone==="string"&&d.phone.length<=30&&!/[^+0-9 -]/.test(d.phone)))throw Error("payout");
    payoutDetails={provider:d.provider as string|null,phone:d.phone as string|null};
    if(route==="/partner/profile"){if(!(payload.code===null||typeof payload.code==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(payload.code)))throw Error("code");add("referral-code",label("Code de parrainage","Referral code"),typeof payload.code==="string"?payload.code:label("Indisponible","Unavailable"));}
    add("payout-edit",label("Modifier mes coordonnées de paiement","Edit payout details"),"",null,"PAYOUT_EDIT");
    if(payoutNotice)add("payout-result",label("Coordonnées de paiement","Payout details"),payoutNotice);
   }
   if(route==="/partner/payment"){
    if(payload.page!==paymentPage||typeof payload.hasPrevious!=="boolean"||typeof payload.hasNext!=="boolean"||payload.hasPrevious!==(paymentPage>1)||!Array.isArray(payload.history)||payload.history.length>50)throw Error("history");
    commissionPage={page:paymentPage,hasPrevious:payload.hasPrevious,hasNext:payload.hasNext};
    const seen=new Set<string>();
    for(const entry of payload.history){const c=obj(entry);if(typeof c.id!=="string"||!/^[A-Za-z0-9_-]{1,140}$/.test(c.id)||seen.has(c.id)||typeof c.amount!=="number"||!Number.isFinite(c.amount)||c.amount<0||c.currency!=="XAF"||typeof c.createdAt!=="string"||!Number.isFinite(Date.parse(c.createdAt))||typeof c.status!=="string"||!/^[A-Z_]{1,40}$/.test(c.status)||!clean(c.event,300))throw Error("history");
     seen.add(c.id);add("commission-"+c.id,clean(c.event,300),new Date(c.createdAt).toISOString().slice(0,10)+" · "+c.status+" · "+String(c.amount)+" XAF",null,"COMMISSION");}
    if(!payload.history.length)add("commission-empty",label("Historique","History"),label("Aucune commission enregistrée.","No recorded commissions."));
   }
   summary=route==="/partner/profile"||route==="/partner/payment"?label("La modification des coordonnées ne déclenche aucun transfert.","Changing payout details does not initiate a transfer."):label("Les autres opérations restent dans le parcours complet.","Other operations remain in the full workspace.");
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
   if(perf.evolutionPercent===null)add("evolution",label("Évolution","Change"),label("Non calculable","Not computable"));else if(typeof perf.evolutionPercent==="number"&&Number.isFinite(perf.evolutionPercent))add("evolution",label("Évolution","Change"),String(perf.evolutionPercent)+" %");
   const seen=new Set<string>();for(const entry of data.institutions){const i=obj(entry);if(typeof i.id!=="string"||!/^[A-Za-z0-9_-]{1,140}$/.test(i.id)||!clean(i.name,300)||seen.has(i.id)||seen.size>=100)throw Error("scope");seen.add(i.id);if(i.id!==id)add("institution-"+i.id,clean(i.name,300),"",null,"INSTITUTION_SELECT");}
   add("unavailable",label("Partenariats, projets, rapports et objectifs","Partnerships, projects, reports and targets"),label("Données non disponibles","Data unavailable"));
   add("signout",label("Se déconnecter","Sign out"),"",null,"SIGNOUT");
   nav("mobility","Ouvrir Mobility","Open Mobility","/institution/mobility");
  }else{
   number("programs","Programmes Mobility","Mobility programs",k.programs);
   number("communications","Communications","Communications",k.communications);
   nav("home","Vue d’ensemble","Overview","/institution");
   summary+=label(" · Instruction et financement dans le parcours complet."," · Case review and funding in the full workspace.");
  }
 }
 return {route,rows,truncated:false,allowed:true,institutionsUnavailable:false,heading,summary,...(payoutDetails?{payoutDetails}:{}),...(commissionPage?{commissionPage}:{}),...(referralKyc?{referralKyc}:{})};
}

export function parsePayoutDraft(raw:string){
 try{if(raw.length>180)return null;const d=obj(JSON.parse(raw));if(Object.keys(d).sort().join(",")!=="phone,provider"||typeof d.provider!=="string"||!["MTN_MOMO","ORANGE_MONEY"].includes(d.provider)||typeof d.phone!=="string"||d.phone.length>30||!/^\+?[0-9][0-9 -]{5,28}[0-9]$/.test(d.phone))return null;
 const digits=d.phone.replace(/\D/g,"");if(digits.length<7||digits.length>15)return null;return {provider:d.provider,phone:d.phone.replace(/[ -]/g,"")};
 }catch{return null;}
}
export async function saveNativePayout(d:NonNullable<ReturnType<typeof parsePayoutDraft>>,token:string){
 const r=await fetch("/api/partner/profile",{method:"PUT",redirect:"error",cache:"no-store",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json","x-jobly-native-payout":"1"},body:JSON.stringify({payoutProvider:d.provider,payoutPhone:d.phone})});
 const result=obj(await r.json().catch(()=>null));
 if(!r.ok)return {ok:false,uncertain:r.status>=500};
 const ok=result.ok===true&&result.payoutProvider===d.provider;
 return {ok,uncertain:!ok};
}
