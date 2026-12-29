import {extractSourceDeadline} from "./date-extraction.ts";
import {publicationDecision} from "./publication-decision.ts";
import { claimDiscovery, finishDiscovery, discoverSlice, heldKeys } from "./discovery-window.ts";
import { buildSourceRunPlan } from "./source-engine.ts";
import { resolveSourceUrl } from "./country-url-resolver.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
const NORMALIZED_VERSION = "jobly-offer-v1";

type NormalizedOffer = {
  displayModel:string;
  sections: Record<string,string[]>;
  presentation:{layout:"STRUCTURED";sourceKey:string;sourceLabel:string;sourceDisplayModel:string;sections:unknown[]};
  aiProcessing:{status:"PENDING"|"COMPLETE";provider:string};
  version: string; title: string | null; company: string | null; location: string[];
  region: string | null; sector: string | null; contractType: string | null; remoteMode: string | null;
  salary: { min: number | null; max: number | null; currency: string | null };
  experience: string[]; education: string[]; skills: string[]; qualities: string[];
  missions: string[]; benefits: string[]; description: string[]; application: string[];
  deadline: string | null; source: { name: string; url: string }; qualityScore: number | null; flags: string[];
};

function normalize(value:string):string {
  return repairMojibake(decodeEntities(value||"")).toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9@.+#/_ -]+/g," ").replace(/\s+/g," ").trim();
}

function cleanHumanText(value:string):string {
  let text=String(value||"")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"\n")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,"\n")
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi,"\n")
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi,"\n")
    .replace(/<(nav|header|footer|aside|form|dialog)\b[^>]*>[\s\S]*?<\/\1>/gi,"\n")
    .replace(/window\.(?:dataLayer|gtag|fbq)\s*\([^\n]*\)?[;]?/gi,"\n")
    .replace(/(?:^|\n)\s*(?:const|let|var)\s+[A-Za-z_$][\w$]*\s*=.*(?:\n|$)/g,"\n")
    .replace(/<[^>]+>/g," ");
  return repairMojibake(decodeEntities(text))
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g," ")
    .replace(/\uFFFD+/g," ").replace(/\r/g,"")
    .replace(/[ \t]+\n/g,"\n").replace(/\n[ \t]+/g,"\n")
    .replace(/[ \t]{2,}/g," ").replace(/\n{3,}/g,"\n\n").trim();
}

function fallbackNormalized(item:any):NormalizedOffer {
  const raw=cleanHumanText(String(item.description||""));
  const sections:Record<string,string[]>={description:[],missions:[],profile:[],formation:[],experience:[],skills:[],qualities:[],benefits:[],application:[]};
  const aliases:Record<string,string>={
    mission:"missions",missions:"missions",responsabilites:"missions","responsabilites principales":"missions",taches:"missions",
    profil:"profile","profil recherche":"profile","profil du candidat":"profile",exigences:"profile",qualifications:"profile",
    formation:"formation",formations:"formation",diplome:"formation",diplomes:"formation",etudes:"formation",
    experience:"experience","experience professionnelle":"experience",competence:"skills",competences:"skills","competences techniques":"skills","savoir faire":"skills",
    qualite:"qualities",qualites:"qualities","savoir etre":"qualities",avantage:"benefits",avantages:"benefits","ce que nous offrons":"benefits","conditions de travail":"benefits",
    candidature:"application","pour postuler":"application","modalites de candidature":"application","comment postuler":"application","documents a fournir":"application","documents a joindre":"application"
  };
  let current="description";
  for(const line of raw.split(/\n+/).map(x=>x.trim()).filter(Boolean)){
    const m=line.match(/^(.{2,80}?)\s*[:：]\s*(.+)$/); const key=m?normalize(m[1]):normalize(line);
    if(aliases[key]){current=aliases[key];if(m?.[2])sections[current].push(m[2].trim());continue;}
    if(/^(missions|responsabilites|taches|profil|formation|experience|competences|qualites|avantages|candidature|pour postuler|description)$/.test(key))continue;
    sections[current].push(line);
  }
  const cleanArray=(xs:string[])=>Array.from(new Set(xs.map(x=>cleanHumanText(x)).filter(x=>x.length>=2))).slice(0,40);
  return {version:NORMALIZED_VERSION,title:cleanHumanText(String(item.title||""))||null,company:cleanHumanText(String(item.company||""))||null,
    location:item.location?String(item.location).split(/[,;|]/).map((x:string)=>cleanHumanText(x)).filter(Boolean):[],region:null,sector:null,
    contractType:inferContract(raw),remoteMode:inferRemote(raw),salary:{min:null,max:null,currency:"XAF"},
    experience:Array.from(new Set([...cleanArray(sections.experience),...extractExperience(raw)])).slice(0,10),education:cleanArray(sections.formation),skills:cleanArray(sections.skills),qualities:cleanArray(sections.qualities),
    missions:cleanArray(sections.missions),benefits:cleanArray(sections.benefits),description:cleanArray(sections.description),application:Array.from(new Set([...cleanArray(sections.application),...extractApplication(raw)])).slice(0,12),
    deadline:item.deadline||null,source:{name:String(item.source||""),url:String(item.url||"")},qualityScore:null,flags:[],
    sections:Object.fromEntries(Object.entries(sections).map(([key,values])=>[key,cleanArray(values)])),
    displayModel:`jobly-source-${String(item.sourceKey||"unknown")}-adaptive-v1`,
    presentation:{layout:"STRUCTURED",sourceKey:String(item.sourceKey||""),sourceLabel:String(item.source||item.sourceKey||"Source"),sourceDisplayModel:`jobly-source-${String(item.sourceKey||"unknown")}-adaptive-v1`,sections:[]},
    aiProcessing:{status:"PENDING",provider:"GEMINI"}};
}

function normalizeAiResult(ai:any,item:any):NormalizedOffer {
  const base=fallbackNormalized(item);
  const arr=(v:any)=>Array.isArray(v)?v.map((x:any)=>cleanHumanText(String(x))).filter((x:string)=>x.length>=2).slice(0,40):[];
  const n=(v:any)=>Number.isFinite(Number(v))?Number(v):null; const s=ai?.sections||{};
  return {...base,title:cleanHumanText(String(ai?.title||base.title||""))||null,company:cleanHumanText(String(ai?.company||base.company||""))||null,
    location:arr(ai?.location).length?arr(ai.location):base.location,region:cleanHumanText(String(ai?.region||""))||null,sector:cleanHumanText(String(ai?.sector||""))||null,
    contractType:cleanHumanText(String(ai?.contractType||base.contractType||""))||null,remoteMode:cleanHumanText(String(ai?.remoteMode||base.remoteMode||""))||null,
    salary:{min:n(ai?.salaryMin),max:n(ai?.salaryMax),currency:cleanHumanText(String(ai?.salaryCurrency||"XAF"))||"XAF"},
    experience:arr(s.experience).length?arr(s.experience):base.experience,education:arr(s.education).length?arr(s.education):base.education,
    skills:arr(s.skills).length?arr(s.skills):base.skills,qualities:arr(s.qualities).length?arr(s.qualities):base.qualities,
    missions:arr(s.missions).length?arr(s.missions):base.missions,benefits:arr(s.benefits).length?arr(s.benefits):base.benefits,
    description:arr(s.description).length?arr(s.description):base.description,application:arr(s.application).length?arr(s.application):base.application,
    deadline:ai?.deadline||base.deadline,qualityScore:n(ai?.qualityScore),flags:arr(ai?.flags)};
}


const DEFAULT_SOURCE_COUNTRY = Deno.env.get("JOBLY_SOURCE_COUNTRY") || "CM";
const CITY_NAMES=["Yaoundé","Douala","Bafoussam","Bamenda","Bertoua","Buea","Ebolowa","Garoua","Maroua","Ngaoundéré","Kribi","Limbe","Kousseri","Mbalmayo","Edéa","Dschang","Foumban","Limbé","Kumba","Kumbo","Nkongsamba","Tiko","Cameroon","Tout le Cameroun"];
function decodeEntities(s:string){return s.replace(/&nbsp;|&#160;/gi," ").replace(/&amp;/gi,"&").replace(/&quot;|&#34;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/&bull;|&#8226;/gi,"•").replace(/&ndash;|&#8211;/gi,"–").replace(/&mdash;|&#8212;/gi,"—");}
function repairMojibake(s:string){if(!/(?:Ã.|Â.|â.)/.test(s))return s;try{const bytes=new Uint8Array([...s].map(ch=>ch.charCodeAt(0)<=255?ch.charCodeAt(0):63));const repaired=new TextDecoder("utf-8",{fatal:false}).decode(bytes);return repaired&&!repaired.includes("�")?repaired:s}catch{return s}}
function clean(s:string|null|undefined){return repairMojibake(decodeEntities((s||"").replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim()))}
function cleanDescription(s:string|null|undefined){if(!s)return "";const text=repairMojibake(decodeEntities(String(s).replace(/<br\s*\/?>(?=.)/gi,"\n").replace(/<\/(p|div|section|article|li|h[1-6])>/gi,"\n").replace(/<li[^>]*>/gi,"• ").replace(/<[^>]+>/g," ").replace(/\r/g,"")));return text.replace(/[ \t]+\n/g,"\n").replace(/\n[ \t]+/g,"\n").replace(/[ \t]{2,}/g," ").replace(/\n{3,}/g,"\n\n").trim()}
function absolute(base:string,href:string){try{return new URL(href,base).toString()}catch{return href}}
function hash(s:string){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(16)}
function inferContract(text:string){const t=text.toLowerCase();if(/\bcdi\b|permanent|full[- ]?time/.test(t))return"CDI";if(/\bcdd\b|temporary|contract/.test(t))return"CDD";if(/stage|internship|intern/.test(t))return"STAGE";if(/freelance/.test(t))return"FREELANCE";return"AUTRE"}
function inferRemote(text:string){const t=text.toLowerCase();if(/remote|télétravail|teletravail/.test(t)&&/hybrid|hybride/.test(t))return"PARTIAL";if(/remote|télétravail|teletravail/.test(t))return"YES";return"NO"}
function inferCity(text:string){const t=text.toLowerCase();return CITY_NAMES.find(c=>t.includes(c.toLowerCase()))||"Cameroon"}
function inferCompany(text:string){const t=clean(text);const m=t.match(/^(.+?)\s+(?:recrute|is hiring|recruits)\b/i);return m?.[1]?.trim()||""}
function inferExperience(text:string){const m=text.match(/(\d+)\s*(?:\+|à|-)\s*(?:\d+)?\s*(?:ans?|years?)/i);return m?Number(m[1]):0}
function extractExperience(text:string):string[]{const out:string[]=[];const patterns=[/(?:au moins|minimum|minimale?|minimum de)\s+(\d+)\s*(?:ans?|years?)/gi,/(\d+)\s*(?:\+|à|-)\s*(?:\d+)?\s*(?:ans?|years?)/gi,/(?:expérience|experience)\s*(?:professionnelle)?\s*[:：-]?\s*([^\n.;]{3,90})/gi];for(const re of patterns){for(const m of text.matchAll(re)){const v=cleanHumanText(String(m[0]||m[1]||"")).trim();if(v.length>=3)out.push(v)}}return Array.from(new Set(out)).slice(0,10)}
function extractApplication(text:string):string[]{const out:string[]=[];const emails=text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi)||[];for(const e of emails)out.push("Email : "+e);const urls=text.match(/https?:\/\/[^\s<>\"']+/gi)||[];for(const u of urls)if(!/facebook|instagram|youtube|linkedin|twitter|google\./i.test(u))out.push("Lien : "+u.replace(/[),.;]+$/,""));const phones=extractPhone(text);for(const p of phones)out.push("Téléphone : "+p);const lines=text.split(/\n+/).map(x=>x.trim()).filter(Boolean);for(const line of lines)if(/postuler|candidature|envoyer.*cv|déposer.*cv|deposer.*cv|apply|application|pour postuler/i.test(line)&&line.length<300)out.push(cleanHumanText(line));return Array.from(new Set(out)).slice(0,12)}
function inferOpportunityType(item:any):"EMPLOI"|"STAGE"|"CONSULTANCE"|"CONCOURS"|"FORMATION"|"RECRUTEMENT_INSUFFISANT"|"APPEL_OFFRES"{
  const title=String(item.title||"");
  const description=String(item.description||"");
  const titleText=normalize(title);
  const text=normalize(title+" "+description);
  if(/\b(appel d[’' ]?offres?|march[ée] public|demande de cotation|tender|procurement|dao|rfq)\b/.test(text)) return "APPEL_OFFRES";
  if(/\b(stage|stagiaire|internship|intern|graduate trainee)\b/.test(text)) return "STAGE";
  if(/\b(consultant|consultante|consultancy|expert indépendant|expert independant|prestataire)\b/.test(text)) return "CONSULTANCE";
  const campusTitle=/\b(concours|admission|examen d'?entree|test d'?entree|formation|certification|masterclass|bootcamp|bourse|programme de formation|atelier de formation|webinaire de formation)\b/.test(titleText);
  if(campusTitle){
    if(/\b(concours|admission|examen d'?entree|test d'?entree)\b/.test(titleText)) return "CONCOURS";
    return "FORMATION";
  }
  const roleSignal=/\b(agent|assistant|assistante|commercial|commerciale|manager|responsable|technicien|technicienne|chauffeur|vendeur|vendeuse|comptable|ingenieur|ingenieure|developpeur|developpeuse|marketing|rh|ressources humaines|charge de|chef de|directeur|directrice|consultant|consultante|coordinateur|coordinatrice|superviseur|superviseuse|stagiaire|stage|intern|offre d'emploi|emploi|poste|data analyst|operations manager)\b/.test(text);
  const campusSignal=/\b(concours|admission|examen d'?entree|test d'?entree|formation|certification|masterclass|bootcamp|cours|bourse d'?etude|programme de formation)\b/.test(text);
  if(campusSignal && !roleSignal){
    if(/concours|admission|examen d'?entree|test d'?entree/.test(text)) return "CONCOURS";
    return "FORMATION";
  }
  const genericRecruitment=/\b(recrutement|recrute)\b|appel a candidatures?|appel a candidature|campagne de recrutement/.test(titleText);
  const explicitRoleInTitle=/\b(agent|assistant|assistante|commercial|commerciale|manager|responsable|technicien|technicienne|chauffeur|vendeur|vendeuse|comptable|ingenieur|ingenieure|developpeur|developpeuse|marketing|rh|charge de|chef de|directeur|directrice|consultant|consultante|coordinateur|coordinatrice|superviseur|superviseuse|stagiaire|stage|intern|emploi|poste)\b/.test(titleText);
  const companySignal=Boolean(String(item.company||"").trim()) || /\b(societe|entreprise|cabinet|organisation|ong|groupe|holding|compagnie|agence)\b/.test(text);
  const applicationSignal=/@|https?:\/\/|postuler|candidature|envoyer (?:votre|son) cv|deposer (?:votre|son) cv|apply|application|contactez|contact/.test(text);
  const substantiveDescription=description.trim().length>=180;
  if(genericRecruitment && !explicitRoleInTitle && !roleSignal && (!companySignal || (!applicationSignal && !substantiveDescription))) return "RECRUTEMENT_INSUFFISANT";
  // A discovery record is not eligible for Jobly Offres until its source\n  // provides a substantive job description. Weak snippets remain stored for\n  // Campus/recovery workflows but are never exposed as employment offers.\n  if(description.trim().length<180) return "RECRUTEMENT_INSUFFISANT";
  return "EMPLOI";
}

function offerQuality(row:any):number {
  const description=String(row.description||"").trim();
  const nc=row.normalizedContent||{};
  const sections=["missions","profile","education","experience","skills","qualities","benefits","application","description"];
  const sectionCount=sections.reduce((n,k)=>n+(Array.isArray(nc?.[k])?nc[k].length:0),0);
  const title=String(row.title||"").trim().length>=4?10:0;
  const company=row.companyId?8:(String(row.company||"").trim()?5:0);
  const body=Math.min(45,Math.floor(description.length/40));
  const structure=Math.min(30,sectionCount*2);
  const quality=Number(row.aiQualityScore);
  const ai=Number.isFinite(quality)?Math.max(0,Math.min(100,quality))*0.25:0;
  return Math.round(title+company+body+structure+ai);
}
function extractPhone(text:string){const matches=text.match(/(?:\+?237[\s.-]?[6-9]\d{2}[\s.-]?\d{3}[\s.-]?\d{3}|6[5-9]\d{7})/g)||[];return matches.map(x=>x.replace(/[\s.-]/g,"")).map(x=>x.startsWith("237")?"+"+x:"+237"+x).filter((x,i,a)=>a.indexOf(x)===i).slice(0,3)}
function extractLinks(html:string,base:string){const out:string[]=[];const re=/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;let m;while((m=re.exec(html))&&out.length<80){const href=absolute(base,m[1]);const label=clean(m[2]);if(label.length>=5&&!/^javascript:/i.test(href)&&!href.includes("#"))out.push(href)}return[...new Set(out)]}
function extractJsonLd(html:string){const jobs:any[]=[];const re=/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;let m;while((m=re.exec(html))){try{const parsed=JSON.parse(m[1]);for(const x of(Array.isArray(parsed)?parsed:[parsed]))if(x?.['@type']==='JobPosting')jobs.push(x)}catch{}}return jobs}
function isLikelyJobUrl(sourceKey:string,url:string){if(sourceKey==="emplois_cameroun")return /emploiscameroun\.com\/offre\//i.test(url);if(sourceKey==="jobincamer")return /jobincamer\.com\/job\//i.test(url);if(sourceKey==="jobinfocamer")return /jobinfocamer\.com\/job\//i.test(url);if(sourceKey==="emploi_cm")return /emploi\.cm/i.test(url)&&(/job=/i.test(url)||/offre|emploi|recrut/i.test(url));return /job|emploi|offre|advert|career|vacan|recruit|recrut|jobs\//i.test(url)}
function parseListing(html:string,base:string,sourceKey:string){const items:any[]=[];for(const j of extractJsonLd(html))items.push({title:clean(j.title),description:cleanDescription(j.description),company:clean(j.hiringOrganization?.name),website:clean(j.hiringOrganization?.url||j.hiringOrganization?.sameAs)||null,location:clean(j.jobLocation?.address?.addressLocality||j.jobLocation?.name),url:j.url||base,deadline:j.validThrough||null,published:j.datePosted||null});for(const url of extractLinks(html,base)){if(!isLikelyJobUrl(sourceKey,url))continue;if(items.some(x=>x.url===url))continue;items.push({title:"",description:"",company:"",location:"",url,deadline:null,published:null})}return items.slice(0,60)}
async function backfillExistingOffers(supabase:any){
  // Backfill is deliberately bounded. It prepares rows for the separate Gemini
  // queue instead of making a long sequence of model calls inside discovery.
  const {data:jobs,error}=await supabase.from("Job")
    .select("id,title,description,companyId,location,deadline,source,sourceKey,sourceUrl,externalId,normalizedContent,normalizedVersion,aiProcessed")
    .eq("isActive",true).or("normalizedVersion.is.null,normalizedContent.is.null").limit(20);
  if(error) throw error;
  let repaired=0,skipped=0;
  for(const job of jobs||[]){
    const item={title:String(job.title||""),company:"",location:String(job.location||""),description:String(job.description||""),deadline:job.deadline||null,url:String(job.sourceUrl||""),source:String(job.source||"Jobly"),sourceKey:String(job.sourceKey||""),published:null};
    if(!item.url || item.description.trim().length<2){skipped++;continue;}
    const normalized=normalizeAiResult(null,item);
    normalized.aiProcessing={status:"PENDING",provider:"GEMINI"};
    const {error:e}=await supabase.from("Job").update({
      normalizedContent:normalized,
      normalizedVersion:NORMALIZED_VERSION,
      normalizedAt:new Date().toISOString(),
      aiProcessed:false,
      aiProcessedAt:null,
      aiQualityScore:null,
      aiSummary:normalized.description.slice(0,3).join(" "),
      aiFlags:normalized.flags,
      aiSkills:normalized.skills,
      updatedAt:new Date().toISOString()
    }).eq("id",job.id);
    if(e) throw e;
    repaired++;
  }
  return {scanned:(jobs||[]).length,repaired,skipped,remainingHint:(jobs||[]).length===20};
}

function sameInstant(a:string|null,b:string|null){
  return a===b || (!!a && !!b && Date.parse(a)===Date.parse(b));
}
Deno.serve(async(req)=>{
 if(req.method!=="POST")return new Response(JSON.stringify({message:"POST required"}),{status:405,headers:{"content-type":"application/json"}});
 const started=Date.now(),hardStop=started+36000;
 let phaseEnd=hardStop;
 const supabase=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{
   global:{fetch:(url,init)=>{
     const remaining=Math.min(hardStop,phaseEnd)-Date.now();
     if(remaining<=0)throw Error("DISCOVERY_TIMEOUT");
     const timeout=AbortSignal.timeout(Math.min(4000,remaining));
     return fetch(url,{...init,signal:init?.signal?AbortSignal.any([init.signal,timeout]):timeout});
   }}
 });
 const dryRun=req.headers.get("x-jobly-dry-run")==="true";let body:any={};try{body=await req.json()}catch{}const SOURCE_COUNTRY=String(req.headers.get("x-jobly-country")||body?.country||DEFAULT_SOURCE_COUNTRY).toUpperCase();
 const activeSources=buildSourceRunPlan(SOURCE_COUNTRY).map(source=>({...source,url:resolveSourceUrl(source,SOURCE_COUNTRY).url||""})).filter(source=>Boolean(source.url)&&source.enabled);
 const maxSources=Math.max(1,Math.min(Math.trunc(Number(body?.maxSources))||2,2));
 const sourceOffset=Number.isSafeInteger(body?.sourceOffset)?Math.max(0,body.sourceOffset%Math.max(activeSources.length,1)):0;
 const rotated=[...activeSources.slice(sourceOffset),...activeSources.slice(0,sourceOffset)];
 const reply=(reason:string,status:number)=>Response.json({ok:false,reason,publication:false},{status});
 if(!activeSources.length)return reply("MARKET_UNAVAILABLE",400);
 let slots:Awaited<ReturnType<typeof claimDiscovery>>;
 try{slots=await claimDiscovery(supabase,SOURCE_COUNTRY,rotated,maxSources,dryRun)}
 catch{return reply("DISCOVERY_WINDOW_UNAVAILABLE",503)}
 let discovered=0,inserted=0,updated=0,expired=0,aiProcessed=0,aiFailed=0;const reviewReasons:Record<string,number>={};const sourceStats:any[]=[];const dryRunOffers:any[]=[];const runBackfill=req.headers.get("x-jobly-backfill")==="true";let backfill:any=null;
 for(const slot of slots){
   const source=rotated.find(s=>s.key===slot.k)!;
   let found=0,si=0,su=0,error="";
   try{
   const until=Math.min(hardStop-4000,Date.now()+15000);
   phaseEnd=until;
   const crawl=await discoverSlice(source,SOURCE_COUNTRY,slot,until-4000);
   const raw=crawl.items.map((x:any)=>({...x,source:source.name,sourceKey:source.key}));
   found=raw.length;
   const items=[];
   for(const r of raw){
     const e=r;
     if(e.title&&e.title.length>=4&&e.url)items.push({...e,source:source.name});
   }
   discovered+=items.length;
   if(dryRun){
     for(const item of items){
       if(Date.now()>=until)throw Error("SOURCE_TIMEOUT");
       const current=await supabase.from("Job")
         .select("id,sourceUrl,countryCode,location,sourcePublishedAt,deadline,createdAt,isActive")
         .eq("sourceKey",source.key).eq("externalId",hash(item.url)).maybeSingle();
       if(current.error)throw Error("DISCOVERY_LOOKUP_FAILED");
       if(current.data?.sourceUrl && current.data.sourceUrl!==item.url){
      reviewReasons.URL_CONFLICT=(reviewReasons.URL_CONFLICT||0)+1;continue;
    }
    const verdict=publicationDecision(item,source.key,SOURCE_COUNTRY,new Date().toISOString(),current.data);
       if(verdict.reason!==null){
         reviewReasons[verdict.reason]=(reviewReasons[verdict.reason]||0)+1;
         continue;
       }
       item.location=verdict.location||current.data?.location||"";
       item.deadline=verdict.deadline;
       item.published=verdict.sourcePublishedAt;
       const ai:any=null;
       const normalizedContent=normalizeAiResult(ai,item);
       const opportunityType=inferOpportunityType(item);
       if(opportunityType==="APPEL_OFFRES" || opportunityType==="CONCOURS" || opportunityType==="FORMATION" || opportunityType==="RECRUTEMENT_INSUFFISANT") continue;
       dryRunOffers.push({country:verdict.countryCode,source:source.name,sourceKey:source.key,title:normalizedContent.title||item.title,company:normalizedContent.company||item.company||null,location:normalizedContent.location,opportunityType,qualityScore:normalizedContent.qualityScore,descriptionLength:String(item.description||"").length,url:item.url,normalizedContent});
     }
     phaseEnd=hardStop;
     sourceStats.push({source:source.name,sourceKey:source.key,found,inserted:0,updated:0,dryRun:true,partial:crawl.partial,...crawl.stats});
     continue;
   }
   for(const item of items){if(Date.now()>=until)throw Error("SOURCE_TIMEOUT");const externalId=hash(item.url||`${item.title}|${item.company}|${item.location}`);const contentHash=hash(`${item.title}|${item.company}|${item.description}|${item.location}|${item.deadline||""}`);const ai:any=null;
    const existing=await supabase.from("Job").select("id,sourceUrl,countryCode,location,sourcePublishedAt,deadline,createdAt,title,description,normalizedContent,normalizedVersion,normalizedAt,aiQualityScore,aiSummary,aiFlags,aiSkills,aiProcessed,aiProcessedAt,contentHash,companyId,updatedAt,lastSeenAt,isActive").eq("sourceKey",source.key).eq("externalId",externalId).maybeSingle();if(existing.error)throw existing.error;
    if(existing.data?.sourceUrl && existing.data.sourceUrl!==item.url){
      reviewReasons.URL_CONFLICT=(reviewReasons.URL_CONFLICT||0)+1;continue;
    }
    const verdict=publicationDecision(item,source.key,SOURCE_COUNTRY,new Date().toISOString(),existing.data);
    if(verdict.reason!==null){
      reviewReasons[verdict.reason]=(reviewReasons[verdict.reason]||0)+1;
      continue;
    }
    item.location=verdict.location||existing.data?.location||"";
    item.deadline=verdict.deadline;
    item.published=verdict.sourcePublishedAt;
    if(existing.data?.contentHash===contentHash && existing.data.normalizedVersion &&
       existing.data.normalizedContent && existing.data.countryCode===verdict.countryCode &&
       sameInstant(existing.data.sourcePublishedAt,verdict.sourcePublishedAt) && sameInstant(existing.data.deadline,verdict.deadline)){
      const touch=await supabase.from("Job").update({lastSeenAt:new Date().toISOString()}).eq("id",existing.data.id).eq("isActive",true);
      if(touch.error)throw touch.error;
      continue;
    }
    const normalizedContent=normalizeAiResult(ai,item);
    const text=`${item.title} ${item.description}`;const opportunityType=inferOpportunityType(item);if(opportunityType==="APPEL_OFFRES" || opportunityType==="CONCOURS" || opportunityType==="FORMATION" || opportunityType==="RECRUTEMENT_INSUFFISANT") continue;const phoneNumbers=extractPhone(text);const applicationEmail=(text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)||[])[0]?.toLowerCase()||null;const applicationReady=Boolean(applicationEmail);let companyId:string|null=null;const companyName=String(ai?.company||item.company||"").trim();const companyWebsite=String(item.website||"").trim()||null;let companyLogo:string|null=null;
    if(companyWebsite){try{const host=new URL(companyWebsite.startsWith("http")?companyWebsite:`https://${companyWebsite}`).hostname.replace(/^www\./,"");companyLogo=`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;}catch{}}
    if(companyName){const matches=await supabase.from("Company").select("id,website,logoUrl").eq("name",companyName).limit(2);
      if(matches.error)throw matches.error;
      if(matches.data?.length>1){
        reviewReasons.AMBIGUOUS_EMPLOYER=(reviewReasons.AMBIGUOUS_EMPLOYER||0)+1;
        continue;
      }
      const existingCompany={data:matches.data?.[0]};
      if(existingCompany.data?.id){companyId=existingCompany.data.id;const updates:any={};if(companyWebsite&&!existingCompany.data.website)updates.website=companyWebsite;if(companyLogo&&!existingCompany.data.logoUrl)updates.logoUrl=companyLogo;if(Object.keys(updates).length)await supabase.from("Company").update(updates).eq("id",companyId);}else{const createdCompany=await supabase.from("Company").insert({name:companyName,website:companyWebsite,logoUrl:companyLogo}).select("id").single();if(createdCompany.error)throw createdCompany.error;companyId=createdCompany.data.id}}const row:any={countryCode:verdict.countryCode,opportunityType,title:normalizedContent.title||ai?.title||item.title,companyId,description:normalizedContent.description.join("\n\n")||cleanDescription(item.description)||`Offre publiée via ${source.name}.`,language:/[àâçéèêëîïôùûüÿœ]/i.test(text)?"fr":"en",location:normalizedContent.location.join(", ")||item.location||null,contractType:normalizedContent.contractType||ai?.contractType||inferContract(text),salaryMin:normalizedContent.salary.min,salaryMax:normalizedContent.salary.max,salaryCurrency:normalizedContent.salary.currency||"XAF",source:source.name,sourceKey:source.key,sourceUrl:item.url,externalId,contentHash,deadline:item.deadline||extractSourceDeadline(item.description,item.url,source.key),sourcePublishedAt:item.published||null,lastSeenAt:new Date().toISOString(),isActive:true,remoteMode:normalizedContent.remoteMode||ai?.remoteMode||inferRemote(text),minExperienceYears:Number.isFinite(ai?.minExperienceYears)?ai.minExperienceYears:inferExperience(text),aiProcessed:Boolean(ai),aiProcessedAt:ai?new Date().toISOString():null,aiSector:normalizedContent.sector||null,aiSummary:ai?.summary||normalizedContent.description.slice(0,3).join(" "),aiQualityScore:normalizedContent.qualityScore!==null&&Number.isFinite(normalizedContent.qualityScore)?Math.max(0,Math.min(100,normalizedContent.qualityScore)):null,aiFlags:Array.isArray(ai?.flags)?ai.flags:[],aiSkills:Array.isArray(ai?.skills)?ai.skills:normalizedContent.skills,normalizedContent,normalizedVersion:NORMALIZED_VERSION,normalizedAt:new Date().toISOString(),updatedAt:new Date().toISOString(),applicationReady,applicationProfile:{channel:applicationEmail?"EMAIL":phoneNumbers.length?"WHATSAPP_PHONE":"SOURCE_ONLY",applicationEmail,phoneNumbers,sourceUrl:item.url,applicationAvailability:applicationReady?"DIRECT":"SOURCE_ONLY",comingSoon:!applicationReady}};
    if(existing.data?.id){
      const candidateQuality=offerQuality(row);
      const existingQuality=offerQuality(existing.data);
      if(!existing.data.normalizedContent || !existing.data.normalizedVersion || candidateQuality>=existingQuality){
        if(existing.data.aiProcessed===true && existing.data.contentHash && existing.data.contentHash===contentHash){
          const previous=existing.data.normalizedContent||{};
          row.aiProcessed=true;
          row.aiProcessedAt=existing.data.aiProcessedAt||null;
          row.aiQualityScore=existing.data.aiQualityScore??null;
          row.aiSummary=existing.data.aiSummary||row.aiSummary;
          row.aiFlags=Array.isArray(existing.data.aiFlags)?existing.data.aiFlags:[];
          row.aiSkills=Array.isArray(existing.data.aiSkills)?existing.data.aiSkills:row.aiSkills;
          row.normalizedContent={...normalizedContent,sections:previous.sections||normalizedContent.sections,presentation:previous.presentation||normalizedContent.presentation,aiClassification:previous.aiClassification||null,aiProcessing:{status:"COMPLETE",provider:"GEMINI",processedAt:existing.data.aiProcessedAt||null}};
          row.normalizedVersion=existing.data.normalizedVersion||NORMALIZED_VERSION;
          row.normalizedAt=existing.data.normalizedAt||row.normalizedAt;
        }
        const{error:e}=await supabase.from("Job").update(row).eq("id",existing.data.id).eq("isActive",true);if(e)throw e;updated++;su++;
      }else{
        // Never let a poorer source refresh destroy an already usable canonical offer.
        const{error:e}=await supabase.from("Job").update({lastSeenAt:row.lastSeenAt,deadline:verdict.deadline,countryCode:verdict.countryCode}).eq("id",existing.data.id).eq("isActive",true);if(e)throw e;
      }
    }else{const{error:e}=await supabase.from("Job").insert(row);if(e)throw e;inserted++;si++}}
   phaseEnd=hardStop;
   const status=await finishDiscovery(supabase,SOURCE_COUNTRY,slot,crawl);
   sourceStats.push({source:source.name,sourceKey:source.key,found,inserted:si,updated:su,status,partial:crawl.partial,...crawl.stats});
   }catch(e){
     phaseEnd=hardStop;
     const code=String((e as {code?:unknown})?.code||"");
     const msg=e instanceof Error?e.message:"";
     error=["23505","23503","23502","PGRST116","57014"].includes(code)?"STORAGE_"+code:
       ["SOURCE_TIMEOUT","CHECKPOINT_REJECTED","POLICY_HOLD","RATE_LIMIT","RESPONSE_LIMIT","SOURCE_SCOPE","LINK_LIMIT","SOURCE_HTTP","EMPTY_LISTING","SOURCE_FORMAT"].includes(msg)?msg:
       e instanceof Error && ["TimeoutError","AbortError"].includes(e.name)?"SOURCE_TIMEOUT":"DISCOVERY_SOURCE_ERROR";
     let checkpoint="PREVIEW";
     if(!dryRun)try{checkpoint=await finishDiscovery(supabase,SOURCE_COUNTRY,slot)}catch{checkpoint="UNCONFIRMED"}
     sourceStats.push({source:source.name,sourceKey:source.key,found,inserted:si,updated:su,error,checkpoint});
   }
 }
 for(const source of rotated.filter(s=>heldKeys.has(s.key)))
   sourceStats.push({source:source.name,sourceKey:source.key,found:0,inserted:0,updated:0,error:"DISTRIBUTION_REVIEW"});
 if(!dryRun&&slots.length&&Date.now()<hardStop-4000){
   if(runBackfill)backfill=await backfillExistingOffers(supabase);
   const now=new Date().toISOString();
   const due=await supabase.from("Job").select("id").eq("isActive",true).lt("deadline",now).limit(50);
   const {data:dead,error:cleanupError}=due.error||!due.data?.length?{data:[],error:due.error}:
     await supabase.from("Job").update({isActive:false,updatedAt:now}).in("id",due.data.map((j:any)=>j.id))
       .eq("isActive",true).lt("deadline",now).select("id");
   if(cleanupError)sourceStats.push({error:"JOB_EXPIRATION_UPDATE_FAILED"});
   expired+=dead?.length||0;
 }
 return new Response(JSON.stringify({ok:slots.length>0 && !sourceStats.some(s=>s.partial||(s.error && s.error!=="DISTRIBUTION_REVIEW")),mode:dryRun?"DRY_RUN":"LIVE",publication:!dryRun && inserted+updated>0,deployment:false,provider:"GEMINI_ASYNC_QUEUE",model:null,country:SOURCE_COUNTRY,sourceWindow:{offset:sourceOffset,maxSources,available:activeSources.length,claimed:slots.length,reason:slots.length?null:"NO_AUTHORIZED_WINDOW_DUE"},discovered,inserted,updated,expired,aiProcessed,aiFailed,aiQueued:dryRun?0:inserted+updated,backfill:dryRun?null:backfill,durationMs:Date.now()-started,sources:sourceStats,reviewReasons,offers:dryRun?dryRunOffers:undefined,lastUpdatedAt:new Date().toISOString()}),{headers:{"content-type":"application/json"}})
});
