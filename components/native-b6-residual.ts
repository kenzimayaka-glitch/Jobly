"use client";
export const baRoutes=["/partner/onboarding","/partner/kyc"] as const;
export const baRoute=(route:string)=>baRoutes.some(x=>x===route);
export const paymentRoute=(route:string)=>/^\/events\/payment\/[A-Za-z0-9_-]{1,140}$/.test(route);
export const paymentMethods=["MTN_MOMO","ORANGE_MONEY","BANK_TRANSFER","OTHER"] as const;
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const clean=(v:unknown,n:number)=>typeof v==="string"?v.replace(/[\x00-\x1f\x7f-\x9f]/g," ").trim().slice(0,n):"";
export function parsePaymentDraft(raw:string){
 try{if(raw.length>1800)return null;const d=obj(JSON.parse(raw));if(Object.keys(d).sort().join(",")!=="method,notes,reference"||typeof d.method!=="string"||!paymentMethods.some(x=>x===d.method)||typeof d.reference!=="string"||d.reference.trim().length<4||d.reference.length>120||typeof d.notes!=="string"||d.notes.length>1000||/[\x00-\x1f\x7f-\x9f]/.test(d.reference)||/[\x00-\x08\x0b-\x1f\x7f-\x9f]/.test(d.notes))return null;
 return {method:d.method,reference:d.reference.trim(),notes:d.notes};
 }catch{return null;}
}
export function parseBaDraft(raw:string){
 try{if(raw.length>200)return null;const d=obj(JSON.parse(raw));if(Object.keys(d).sort().join(",")!=="antiFraud,privacy,programme,security"||!Object.values(d).every(x=>x===true))return null;
 return {programme:true,privacy:true,security:true,antiFraud:true};
 }catch{return null;}
}
export type NativeBaAgreement={id:string;version:string;document:string;kycStatus:string};
export function parseNativeBaAgreement(raw:unknown):NativeBaAgreement|null{
 const data=obj(raw),partner=obj(data.partner),kyc=obj(data.kyc),agreement=obj(data.agreement);
 const id=agreement.id,version=agreement.version,document=agreement.documentContent,kycStatus=kyc.status;
 if(!["SUBMITTED","VERIFIED","APPROVED"].includes(String(kycStatus))||agreement.status!=="ACCEPTED"||agreement.agreementType!=="BRAND_AMBASSADOR_FREELANCE"||typeof id!=="string"||!/^[A-Za-z0-9_-]{1,140}$/.test(id)||partner.agreementId!==id||typeof version!=="string"||!/^[A-Za-z0-9_.-]{1,100}$/.test(version)||typeof document!=="string"||!document.trim()||document.length>16000||/[\x00-\x08\x0b-\x1f\x7f-\x9f]/.test(document))return null;
 return {id,version,document,kycStatus:String(kycStatus)};
}
export async function fetchResidualCatalog(route:string,opts:RequestInit,lang:string){
 const en=lang==="en",l=(fr:string,eng:string)=>en?eng:fr;
 const rows:{id:string;category:string;title:string;detail:string;href:null;memberCount:null;postCount:null}[]=[];
 const add=(id:string,title:string,detail:string,category="INFO")=>rows.push({id,category,title,detail,href:null,memberCount:null,postCount:null});
 const read=async(url:string)=>{const r=await fetch(url,{...opts,redirect:"error"});if(!r.ok)throw Error("residual");return obj(await r.json());};
 let heading="",summary="";let baAgreement:NativeBaAgreement|null=null;
 if(baRoute(route)){
  const d=await read("/api/partner/native-referral?view="+encodeURIComponent(route));if(d.route!==route||typeof d.canSubmit!=="boolean")throw Error("scope");
  heading=l("Vérification Brand Ambassador","Brand Ambassador verification");
  const labels:Record<string,string>={SUBMITTED:l("Dossier transmis, vérification humaine en attente","Submitted, human review pending"),PENDING:l("En attente","Pending"),REJECTED:l("Refusé","Rejected"),VERIFIED:l("Statut enregistré : vérifié","Recorded status: verified")};
  add("status",l("État du dossier","Application status"),labels[String(d.kyc)]||l("Indisponible","Unavailable"));
  add("terms",l("Conditions du programme","Program terms"),clean(d.termsVersion,100));
  if(d.canSubmit)add("ba-draft",l("Préparer le dossier","Prepare application"),"","BA_DRAFT");
  else if(["SUBMITTED","VERIFIED"].includes(String(d.kyc))){
   try{baAgreement=parseNativeBaAgreement(await read("/api/partner/ba-onboarding"));}catch{}
   if(!baAgreement)add("agreement-unavailable",l("Accord indisponible","Agreement unavailable"),l("Actualisez pour vérifier le document enregistré.","Refresh to verify the recorded document."));
  }
  summary=l("Relevez votre position et transmettez les deux faces depuis le formulaire Android. La validation reste humaine.","Obtain your location and submit both sides in the Android form. Human review remains required.");
 }else if(paymentRoute(route)){
  const id=route.split("/").pop()!,d=await read("/api/events/payments/"+id+"/manual"),p=obj(d.payment),event=obj(d.event);
  if(p.id!==id||typeof p.amount!=="number"||!Number.isFinite(p.amount)||p.amount<0||typeof p.currency!=="string"||!/^[A-Z]{3}$/.test(p.currency)||!clean(event.title,300)||!["PUBLICATION","FEATURED"].includes(String(d.purpose))||typeof d.canSubmit!=="boolean")throw Error("payment");
  heading=l("Confirmer votre paiement","Confirm your payment");
  add("event",clean(event.title,300),d.purpose==="PUBLICATION"?l("Publication","Publication"):l("Mise en avant","Featured"));
  add("amount",l("Montant","Amount"),String(p.amount)+" "+p.currency);
  add("reference",l("Référence JOBLY","JOBLY reference"),id);
  add("instructions",l("Instructions de paiement","Payment instructions"),clean(d.instructions,1000));
  const sub=obj(d.submission);
  const statuses:Record<string,string>={SUBMITTED:l("En attente de validation Finance","Awaiting Finance review"),APPROVED:l("Paiement validé","Payment approved"),REJECTED:l("Justificatif rejeté","Proof rejected")};
  add("status",l("État du paiement","Payment status"),statuses[String(sub.status)]||clean(p.status,100));
  if(clean(sub.transactionReference,120))add("receipt-reference",l("Référence transmise","Submitted reference"),clean(sub.transactionReference,120));
  if(clean(sub.reviewNote,1000))add("finance-note",l("Note Finance","Finance note"),clean(sub.reviewNote,1000));
  if(d.canSubmit&&p.status==="PENDING"&&(!d.submission||sub.status==="REJECTED"))add("payment-draft",l("Préparer le justificatif","Prepare payment proof"),"","PAYMENT_DRAFT");
  else if(sub.status==="APPROVED"&&typeof event.id==="string"&&/^[A-Za-z0-9_-]{1,140}$/.test(event.id))add("event-approved",l("Voir l’événement","View event"),event.id,"PAYMENT_EVENT");
  summary=l("Le justificatif et la confirmation finale sont requis. Aucun transfert ni publication automatique.","Proof and final confirmation are required. No automatic transfer or publication.");
 }else throw Error("route");
 return {route,rows,truncated:false,allowed:true,institutionsUnavailable:false,heading,summary,...(baAgreement?{baAgreement}:{})};
}
