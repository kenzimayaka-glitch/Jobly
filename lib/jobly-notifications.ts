import { adaptiveMatch } from "./job-compatibility.ts";
import { resolveEffectivePublicationDate } from "../supabase/functions/_shared/job-freshness.ts";
import { normalizeJobLanguage } from "./jobLanguage.ts";

export const MATCH_ALERT_THRESHOLD = 90;
export const ALERT_CATEGORIES = ["matching","applications","recruitment","messages","support","billing","security","events","community","jia","updates","other"] as const;
export type AlertCategory = typeof ALERT_CATEGORIES[number];
export type Preferences = Record<AlertCategory, boolean> & { push: boolean };
export const initialPreferences = (): Preferences => Object.assign(
  Object.fromEntries(ALERT_CATEGORIES.map(k => [k,!["events","community","jia","other"].includes(k)])) as Record<AlertCategory,boolean>, {push:false});
export function preferences(input: unknown): Preferences {
  const defaults = initialPreferences();
  if(input && typeof input === "object") for(const k of [...ALERT_CATEGORIES,"push"] as const) {
    const v=(input as Record<string,unknown>)[k]; if(typeof v==="boolean")defaults[k]=v;
  }
  return defaults;
}
export function validPreferencePatch(input:unknown): input is Partial<Preferences>{
  return !!input && typeof input==="object" && !Array.isArray(input) && Object.keys(input).length>0 &&
    Object.entries(input).every(([k,v])=> ([...ALERT_CATEGORIES,"push"] as string[]).includes(k) && typeof v==="boolean");
}
export function alertCategory(type: string): AlertCategory {
  const t=type.toUpperCase();
  if(t.startsWith("MATCH90")||t.includes("MATCH"))return "matching";
  if(/SECURITY|DEVICE|LOGIN|PASSWORD|RECOVERY/.test(t))return "security";
  if(/PAYMENT|BILLING|SUBSCRIPTION|REFUND|COMMISSION/.test(t))return "billing";
  if(/SUPPORT|TICKET/.test(t))return "support";
  if(/MESSAGE|CHAT/.test(t))return "messages";
  if(t==="NEW_APPLICATION"||/RECRUIT|INTERVIEW|CANDIDATE/.test(t))return "recruitment";
  if(t==="OFFER"||t==="REJECTED"||/APPLICATION|DEADLINE/.test(t))return "applications";
  if(/EVENT|MASTERCLASS|CAMPUS|TRAINING/.test(t))return "events";
  if(/COMMUNITY|GROUP|MODERAT/.test(t))return "community";
  if(t.startsWith("JIA"))return "jia";
  if(/VERSION|UPDATE|RELEASE/.test(t))return "updates";
  return "other";
}
export function qualifiesForMatchAlert(score:ReturnType<typeof adaptiveMatch>){
  // Do not send an inflated 100% consisting of just a headline, or hide unknown required criteria.
  return score.rawMatchPercent>=MATCH_ALERT_THRESHOLD-1e-9 && score.matchPercent>=MATCH_ALERT_THRESHOLD && score.confidence===100 &&
    score.breakdown.filter(x=>x.required && x.score!=null).length>=2 &&
    score.breakdown.every(x=>!x.required||!["MISMATCH","UNKNOWN"].includes(x.status));
}
export const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const fidPattern=/^[A-Za-z0-9_-]{22}$/;
export function matchKey(source:"recruiter"|"discovery",job:string,talent:string){
  if(!uuid.test(job)||!uuid.test(talent)) throw Error("Invalid match identity");
  return "MATCH90:"+source+":"+job+":"+talent;
}
export function isActiveOffer(job:any,source:"recruiter"|"discovery",now=new Date()){
  if(source==="recruiter"&&(job.status!=="published"||job.applicationReady!==true))return false;
  if(source==="discovery"&&(job.isActive!==true||(job.opportunityType&&job.opportunityType!=="EMPLOI")))return false;
  // Recruiter publication date is the same established date applied in /api/jobs.
  const f=resolveEffectivePublicationDate({sourcePublishedAt:source==="recruiter"?job.createdAt:job.sourcePublishedAt,
      firstHarvestAt:job.firstHarvestAt,createdAt:job.createdAt,deadline:job.deadline,now:now.toISOString()});
  return f.visible;
}
export function candidateLanguages(user:any):string[]{
  return Array.from(new Set([...(Array.isArray(user?.preferredLanguages)?user.preferredLanguages:[]),
    ...(user?.englishLevel?["en"]:[])].map(normalizeJobLanguage).filter((x):x is NonNullable<typeof x>=>Boolean(x))));
}
export function countryCode(value:unknown):string|null{
  const n=String(value||"").toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
  const map:Record<string,string>={CAMEROUN:"CM",CAMEROON:"CM",SENEGAL:"SN",GABON:"GA",CONGO:"CG","REPUBLIQUE DU CONGO":"CG",CENTRAFRIQUE:"CF",TCHAD:"TD","GUINEE EQUATORIALE":"GQ","COTE D IVOIRE":"CI","COTE D'IVOIRE":"CI",BENIN:"BJ","BURKINA FASO":"BF",GUINEE:"GN",MALI:"ML",NIGER:"NE",TOGO:"TG",GHANA:"GH",NIGERIA:"NG",RWANDA:"RW","AFRIQUE DU SUD":"ZA","SOUTH AFRICA":"ZA",ZAMBIE:"ZM",ZAMBIA:"ZM",OUGANDA:"UG",UGANDA:"UG",LIBERIA:"LR","SOUDAN DU SUD":"SS","SOUTH SUDAN":"SS",ESWATINI:"SZ"};
  return /^[A-Z]{2}$/.test(n)?n:map[n]||null;
}
export function eligibleMarket(user:any,job:any):boolean{
  const home=countryCode(user.country),market=countryCode(job.countryCode);
  // Alert in the canonical local market; do not bypass paid international selectors.
  return !!home && !!market && home===market;
}
export function pushAllowed(p:Preferences,notice:{type:string;channels?:{push?:boolean}}){
  return p.push && p[alertCategory(notice.type)] && (notice.channels?.push===true || ["NEW_APPLICATION","APPLICATION_VIEWED","INTERVIEW","OFFER","REJECTED","JOBLY_EVENT","JOBLY_EVENT_PARTNER_OPPORTUNITY","COMMUNITY_CREATED","COMMUNITY_MODERATION"].includes(notice.type));
}
export function safePush(locale:string){
  const localized:Record<string,[string,string]>={fr:["Jobly","Une nouvelle notification vous attend."],en:["Jobly","You have a new notification."],ar:["Jobly","لديك إشعار جديد."],es:["Jobly","Tienes una nueva notificación."],pt:["Jobly","Tem uma nova notificação."],sw:["Jobly","Una arifa mpya."]};
  const [title,body]=localized[locale]||localized.fr;
  return {title,body}; // Never disclose CV, application, employer or score on the lock screen.
}
