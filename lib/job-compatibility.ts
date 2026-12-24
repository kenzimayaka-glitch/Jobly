import { normalizeJobLanguage } from "./jobLanguage.ts";
export type Profile = { targetRoles: string[] | null; targetCities: string[] | null; contractPreferences: string[] | null; remotePreference: string | null; preferredSectors?: string[] | null; location?: string | null; headline?: string | null; summary?: string | null };
type Skill = { name: string; level?: string | null };
type Education = { degree?: string | null; field?: string | null };
type Experience = { startDate: string; title?: string | null; description?: string | null };
type MatchableJob = { title:string; description?:string|null; location:string|null; contractType:string|null; remoteMode:string|null; minExperienceYears:number|null; sector?:string|null; tags?:string[]; language?:string|null; languageRequirements?:string[]|null };
export function computeYearsExperience(experiences:Experience[]):number|null { if(!experiences.length)return null; const earliest=experiences.map(e=>new Date(e.startDate).getTime()).filter(t=>!Number.isNaN(t)).sort((a,b)=>a-b)[0]; if(earliest===undefined)return null; return Math.max(0,Math.floor((Date.now()-earliest)/(1000*60*60*24*365))); }
export function normalize(value:string|null|undefined):string { return (value||"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""); }
type MatchCriterion = { id:string; label:string; score:number|null; weight:number; required:boolean; status:"MATCH"|"PARTIAL"|"MISMATCH"|"UNKNOWN"; candidateValue?:string|null; expectedValue?:string|null };
function detectExp(text:string,min:number|null){if(min!=null&&min>0)return min;const m=normalize(text).match(/(?:minimum|min|au moins|plus de)\s*(\d+)\s*(?:ans?|annees?|years?)/);return m?Number(m[1]):null;}
function detectEdu(text:string){const n=normalize(text);if(/bac\s*\+\s*5|bac5|master|mba|ingenieur|doctorat|phd/.test(n))return 5;if(/bac\s*\+\s*4|bac4|maitrise/.test(n))return 4;if(/bac\s*\+\s*3|bac3|licence|bachelor/.test(n))return 3;if(/bac\s*\+\s*2|bac2|bts|dut|deug/.test(n))return 2;if(/baccalaureat|high school/.test(n))return 0;return null;}
function eduLevel(value:string|null|undefined){const n=normalize(value);if(!n)return null;if(/doctorat|phd/.test(n))return 6;if(/master|mba|ingenieur|engineering/.test(n))return 5;if(/maitrise/.test(n))return 4;if(/licence|bachelor/.test(n))return 3;if(/bts|dut|deug|bac\s*\+\s*2/.test(n))return 2;if(/bac|baccalaureat|high school/.test(n))return 0;return null;}
const COMMON_SKILLS=["excel","power bi","tableau","sql","python","java","javascript","typescript","react","next.js","node.js","php","laravel","sap","salesforce","hubspot","crm","erp","kobo collect","powerpoint","word","google analytics","marketing digital","communication","negociation","gestion de projet","project management","analyse de donnees","data analysis","business development","vente","sales","prospection","relation client","customer service","recrutement","rh","ressources humaines","comptabilite","finance","audit","gestion de portefeuille","lead generation","social media","seo","sem","canva"];
function extractRequiredSkills(text:string,tags:string[],candidateSkills:string[]){
  const n=normalize(text);
  const tagged=tags.map(normalize).filter(x=>x.length>2);
  const explicit=/(competences? requises?|competences? cles|profil recherche|requis|exige|obligatoire|required|must|mandatory|maitrise|proficiency)/.test(n);
  const lexicon=explicit?COMMON_SKILLS.filter(skill=>n.includes(normalize(skill))):[];
  const mentionedCandidate=explicit?candidateSkills.map(normalize).filter(skill=>skill.length>2&&n.includes(skill)):[];
  return Array.from(new Set([...tagged,...lexicon,...mentionedCandidate])).filter(Boolean);
}
function languageScore(preferred:string[],required:string):number|null { return preferred.includes(required) ? 1 : null; }
export function adaptiveMatch(profile:Profile,years:number|null,experiences:Experience[],skills:Skill[],education:Education[],job:MatchableJob,preferredLanguages:string[]=[]){
  const offer=[job.title,job.description,job.location,job.contractType,job.remoteMode,job.sector,...(job.tags||[])].filter(Boolean).join(" ");
  const offerN=normalize(offer);
  const candidate=[profile.headline,profile.summary,profile.location,...(profile.targetRoles||[]),...(profile.preferredSectors||[]),...experiences.map(x=>(x.title||"")+" "+(x.description||"")),...skills.map(x=>(x.name||"")+" "+(x.level||"")),...education.map(x=>(x.degree||"")+" "+(x.field||""))].filter(Boolean).join(" ");
  const candidateN=normalize(candidate);

  const stop=new Set(["assistant","assistante","responsable","manager","senior","junior","de","du","des","la","le","les","un","une","et","en","au","aux","pour","avec","dans","sur","of","the","and","with","for"]);
  const tokens=(value:string)=>normalize(value).split(/[^a-z0-9+#.]+/).filter(x=>x.length>2&&!stop.has(x));
  const similarity=(a:string,b:string)=>{
    const A=new Set(tokens(a)),B=new Set(tokens(b));
    if(!A.size||!B.size)return 0;
    let hit=0; for(const x of A) if(Array.from(B).some(y=>x===y||x.includes(y)||y.includes(x))) hit++;
    return hit/Math.max(A.size,B.size);
  };

  const roles=[...(profile.targetRoles||[]),profile.headline||"",...experiences.map(x=>x.title||"")].filter(Boolean);
  const roleScore=roles.length?Math.max(...roles.map(r=>similarity(r,job.title))):null;
  const criteria:MatchCriterion[]=[{
    id:"role",label:"Métier / fonction",score:roleScore==null?null:Math.min(1,roleScore*1.35),weight:20,required:true,
    status:roleScore==null?"UNKNOWN":roleScore>=.72?"MATCH":roleScore>=.35?"PARTIAL":"MISMATCH",
    candidateValue:roles.slice(0,3).join(", ")||null,expectedValue:job.title
  }];

  const candidateSkillNames=skills.map(x=>normalize(x.name)).filter(Boolean);
  const requiredSkills=extractRequiredSkills(offer,job.tags||[],candidateSkillNames);
  if(requiredSkills.length){
    const hit=requiredSkills.filter(req=>candidateSkillNames.some(skill=>skill===req||skill.includes(req)||req.includes(skill))).length;
    const score=hit/requiredSkills.length;
    const required=requiredSkills.length>0;
    criteria.push({
      id:"skills",label:"Compétences",score,weight:30,required,
      status:score>=.85?"MATCH":score>0?"PARTIAL":"MISMATCH",
      candidateValue:skills.map(x=>x.name).filter(Boolean).slice(0,8).join(", ")||null,
      expectedValue:requiredSkills.slice(0,10).join(", ")
    });
  }

  const exp=detectExp(offer,job.minExperienceYears);
  if(exp!=null) {
    const score=years==null?null:years>=exp?1:Math.max(0,years/Math.max(exp,1));
    criteria.push({
      id:"experience",label:"Expérience",score,weight:20,required:true,
      status:score==null?"UNKNOWN":years==null?"UNKNOWN":years>=exp?"MATCH":years>0?"PARTIAL":"MISMATCH",
      candidateValue:years==null?"Non renseigné":String(years)+" ans",
      expectedValue:String(exp)+" ans min."
    });
  }

  const ed=detectEdu(offer);
  if(ed!=null){
    const levels=education.map(x=>eduLevel(x.degree)).filter((x):x is Exclude<ReturnType<typeof eduLevel>,null>=>x!=null);
    const best=levels.length?Math.max(...levels):null;
    const score=best==null?null:best>=ed?1:best/Math.max(ed,1);
    criteria.push({
      id:"education",label:"Niveau d'études",score,weight:12,required:true,
      status:score==null?"UNKNOWN":score>=1?"MATCH":score>0?"PARTIAL":"MISMATCH",
      candidateValue:education.map(x=>x.degree||"").filter(Boolean).slice(0,3).join(", ")||null,
      expectedValue:ed>=5?"Bac+5 / Master":ed===4?"Bac+4":ed===3?"Bac+3 / Licence":ed===2?"Bac+2":"Baccalauréat"
    });
  }

  const languageRequirements=(job.languageRequirements||[]).map(x=>normalizeJobLanguage(x)).filter((x):x is NonNullable<ReturnType<typeof normalizeJobLanguage>>=>Boolean(x));
  for(const lang of languageRequirements){
    const score=languageScore(preferredLanguages,lang);
    criteria.push({
      id:"language-"+lang,label:"Langue — "+lang,score,weight:10/Math.max(languageRequirements.length,1),
      required:true,status:score==null?"UNKNOWN":"MATCH",
      candidateValue:score==null?"Non renseigné":lang,
      expectedValue:lang
    });
  }

  const loc=normalize(job.location);
  const locs=[...(profile.targetCities||[]),profile.location||""].map(normalize).filter(Boolean);
  if(loc) criteria.push({
    id:"location",label:"Localisation",score:locs.length?(locs.some(x=>loc.includes(x)||x.includes(loc))?1:0):null,weight:5,required:false,
    status:locs.length?(locs.some(x=>loc.includes(x)||x.includes(loc))?"MATCH":"MISMATCH"):"UNKNOWN",
    candidateValue:locs[0]||null,expectedValue:job.location
  });

  const sec=normalize(job.sector);
  const secs=(profile.preferredSectors||[]).map(normalize).filter(Boolean);
  if(sec) criteria.push({
    id:"sector",label:"Secteur",score:secs.length?(secs.some(x=>sec.includes(x)||x.includes(sec))?1:0):null,weight:2,required:false,
    status:secs.length?(secs.some(x=>sec.includes(x)||x.includes(sec))?"MATCH":"MISMATCH"):"UNKNOWN",
    candidateValue:secs.join(", ")||null,expectedValue:job.sector
  });

  const contract=normalize(job.contractType);
  const contracts=(profile.contractPreferences||[]).map(normalize).filter(Boolean);
  if(contract) criteria.push({
    id:"contract",label:"Type de contrat",score:contracts.length?(contracts.includes(contract)?1:0):null,weight:1,required:false,
    status:contracts.length?(contracts.includes(contract)?"MATCH":"MISMATCH"):"UNKNOWN",
    candidateValue:contracts.join(", ")||null,expectedValue:job.contractType
  });

  const remote=normalize(job.remoteMode),remotePref=normalize(profile.remotePreference);
  if(remote&&remote!=="no") criteria.push({
    id:"remote",label:"Télétravail",score:remotePref?(remotePref==="indifferent"||remotePref===remote?1:(remotePref==="yes"&&remote==="partial"?.5:0)):null,weight:1,required:false,
    status:remotePref?(remotePref==="indifferent"||remotePref===remote||(remotePref==="yes"&&remote==="partial")?"MATCH":"MISMATCH"):"UNKNOWN",
    candidateValue:profile.remotePreference||null,expectedValue:job.remoteMode
  });

  const known=criteria.filter(x=>x.score!=null);
  const totalWeight=known.reduce((sum,x)=>sum+x.weight,0);
  const rawMatchPercent=totalWeight?known.reduce((sum,x)=>sum+(x.score||0)*x.weight,0)/totalWeight*100:0;
  const matchPercent=Math.round(rawMatchPercent);
  const required=criteria.filter(x=>x.required);
  const knownRequired=required.filter(x=>x.score!=null);
  const confidence=Math.round((knownRequired.length/Math.max(required.length,1))*100);
  return {matchPercent,rawMatchPercent,confidence,breakdown:criteria};
}
