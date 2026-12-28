import { readMarkets } from "../../../lib/joblyPublisherFeed";
import { readRemoteCM } from "../../../lib/joblyRemoteCM";
import { getAfricaCountry, resolveAfricaCountryCode } from "../../../lib/countries/africa";
import { resolveApplicationContact } from "../../../lib/applicationEngine";
import { cleanCompanyName, cleanJobDescription, cleanJobTitle, extractCompanyNameFromDescription } from "../../../lib/jobContent";
import { NextRequest, NextResponse } from "next/server";
import { adminClient, getAuthUser } from "../../../lib/server-auth";
import { normalizeJobLanguage } from "../../../lib/jobLanguage";
import { adaptiveMatch, computeYearsExperience, normalize } from "../../../lib/job-compatibility";
import { getActivePlanCode } from "../../../lib/entitlements";
import { evaluateTalentMarketAction, normalizeTargetCountryCodes } from "../../../lib/talentMarketEntitlements";
import { resolveEffectivePublicationDate } from "../../../supabase/functions/_shared/job-freshness";
import { enforceApiRateLimit } from "../../../lib/server-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const DEFAULT_FEED_SIZE = 200;
const MAX_FEED_SIZE = 200;

type Profile = { targetRoles: string[] | null; targetCities: string[] | null; contractPreferences: string[] | null; remotePreference: string | null; preferredSectors?: string[] | null; location?: string | null; headline?: string | null; summary?: string | null };
type Skill = { name: string; level?: string | null };
type Education = { degree?: string | null; field?: string | null };
type Experience = { startDate: string; title?: string | null; description?: string | null };
type NormalizedContent = { version?:string; title?:string|null; company?:string|null; location?:string[]; contractType?:string|null; remoteMode?:string|null; salary?:{min:number|null;max:number|null;currency:string|null}; deadline?:string|null; description?:string[]; missions?:string[]; profile?:string[]; education?:string[]; experience?:string[]; skills?:string[]; qualities?:string[]; benefits?:string[]; application?:string[]; sector?:string|null; source?:{name?:string;url?:string}; qualityScore?:number|null };
type Job = { id:string; opportunityType?:string|null; title:string; description:string; location:string|null; contractType:string|null; remoteMode:string|null; minExperienceYears:number|null; isActive:boolean; createdAt:string; companyId:string|null; source:string|null; sourceUrl:string|null; deadline:string|null; lastSeenAt:string|null; sourcePublishedAt:string|null; applicationReady:boolean; applicationProfile:Record<string,unknown>; visualUrl:string|null; visualSource:string|null; applicationCheckedAt:string|null; language?:string|null; languageOriginal?:string|null; languageRequirements?:string[]|null; aiSector?:string|null; normalizedContent?:NormalizedContent|null; aiSkills?:unknown; tags?:string[] };
type Company = { id:string; name:string; logoUrl:string|null; description:string|null; website:string|null; verified:boolean };
async function fetchAllActiveJobs(
  supabase: ReturnType<typeof adminClient>,
  countryCodes?: string[],
) {
  if (countryCodes && countryCodes.length === 0) return { data: [] as Job[], error: null };
  const pageSize = 500;
  const rows: Job[] = [];
  for (let from = 0; ; from += pageSize) {
    const baseQuery = supabase.from("Job").select("*").eq("isActive", true);
    const scopedQuery = countryCodes?.length ? baseQuery.in("countryCode", countryCodes) : baseQuery;
    const { data, error } = await scopedQuery
      .order("createdAt", { ascending: false }).order("id", { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) throw new Error(error.message);
    const batch = (data || []) as Job[];
    rows.push(...batch);
    if (batch.length < pageSize) break;
  }
  return { data: rows, error: null };
}

function isGenericCompanyName(name:string|null|undefined){const n=normalize(name);return !n||n==="entreprise"||n==="employeur non precise"||n==="entreprise de la place";}
function companyDomain(website:string|null|undefined):string|null { if(!website) return null; try { const raw=website.startsWith("http")?website:`https://${website}`; return new URL(raw).hostname.toLowerCase().replace(/^www\\./,"") || null; } catch { return null; } }
type RecruiterJobRow = { id:string; title:string; companyName:string; description:string; location:string|null; contract:string|null; remoteMode:string|null; minExperienceYears:number|null; status:string; createdAt:string; sourceType:string; sourceUrl:string|null; sourcePlatform:string|null; applicationReady:boolean; applicationProfile:Record<string,unknown>; visualUrl:string|null; visualSource:string|null; applicationCheckedAt:string|null; sector?:string|null; tags?:string[]; language?:string|null; languageRequirements?:string[]|null };
type MatchableJob = { title:string; description?:string|null; location:string|null; contractType:string|null; remoteMode:string|null; minExperienceYears:number|null; sector?:string|null; tags?:string[]; language?:string|null; languageRequirements?:string[]|null };


export async function GET(request:NextRequest){
 try{
  const authUser=await getAuthUser(request);if(!authUser)return NextResponse.json({message:"Session requise."},{status:401});
  const supabase=adminClient();
  const rateLimitResponse = await enforceApiRateLimit(request, supabase, {
    scope: "job-feed",
    identity: `user:${authUser.id}`,
    accountWindows: [{ limit: 12, windowSeconds: 60 }, { limit: 60, windowSeconds: 3600 }],
    ipWindows: [{ limit: 90, windowSeconds: 60 }, { limit: 500, windowSeconds: 3600 }],
    requireIp: true,
  });
  if (rateLimitResponse) return rateLimitResponse;
  const {data:user,error:userError}=await supabase.from("User").select("id").eq("authUserId",authUser.id).maybeSingle();
  if(userError)throw new Error(userError.message);
  if(!user)return NextResponse.json({message:"Compte Jobly introuvable."},{status:404});
  const {searchParams}=new URL(request.url);
  const filterContract=searchParams.get("contractType"),filterCity=searchParams.get("city"),filterRemote=searchParams.get("remote"),search=searchParams.get("q");
  const requestedScope=searchParams.get("scope") || "local";
  const scope=requestedScope==="africa" ? "africa" : requestedScope==="countries" ? "countries" : "local";
  const targetCountryCodes=normalizeTargetCountryCodes((searchParams.get("targetCountryCodes")||"").split(","));
  if(scope==="countries"){
    const plan=await getActivePlanCode(supabase,user.id,"TALENT");
    const decision=evaluateTalentMarketAction({plan,action:"PREPARE_MULTI_COUNTRY",scope:"COUNTRIES",targetCountryCodes});
    if(!decision.allowed)return NextResponse.json({message:decision.reason,code:"TALENT_MARKET_ENTITLEMENT_REQUIRED",market:{scope,targetCountryCodes,action:"PREPARE_MULTI_COUNTRY",requiredPlan:"START"}},{status:403});
  }
  const requestedSize=Number(searchParams.get("limit")||DEFAULT_FEED_SIZE);const limit=Math.min(Math.max(Number.isFinite(requestedSize)?Math.trunc(requestedSize):DEFAULT_FEED_SIZE,1),MAX_FEED_SIZE);
  const requestedPage=Number(searchParams.get("page"));
  const page=Number.isSafeInteger(requestedPage)&&requestedPage>0?requestedPage:1;
  const freshnessNow=new Date();
  const freshnessNowIso=freshnessNow.toISOString();
  const [profileRes,experiencesRes,skillsRes,educationRes,recruiterJobsRes,userRes]=await Promise.all([
   supabase.from("Profile").select("targetRoles,targetCities,contractPreferences,remotePreference,preferredSectors,location,headline,summary").eq("userId",user.id).maybeSingle(),
   supabase.from("Experience").select("startDate,title,description").eq("userId",user.id),
   supabase.from("Skill").select("name,level").eq("userId",user.id),
   supabase.from("Education").select("degree,field").eq("userId",user.id),
   supabase.from("RecruiterJob").select("*").eq("status","published").eq("applicationReady",true).gte("createdAt", new Date(freshnessNow.getTime()-62*86400000).toISOString()).order("createdAt",{ascending:false}),
   supabase.from("User").select("country,preferredLanguages,englishLevel,role").eq("id",user.id).maybeSingle()
  ]);
  if(profileRes.error)throw new Error(profileRes.error.message);if(userRes.error)throw new Error(userRes.error.message);if(experiencesRes.error)throw new Error(experiencesRes.error.message);if(skillsRes.error)throw new Error(skillsRes.error.message);if(educationRes.error)throw new Error(educationRes.error.message);if(recruiterJobsRes.error)throw new Error(recruiterJobsRes.error.message);
  const profile:Profile=profileRes.data||{targetRoles:[],targetCities:[],contractPreferences:[],remotePreference:"INDIFFERENT",preferredSectors:[]};
  const preferredLanguages=Array.from(new Set([...(Array.isArray((userRes.data as any)?.preferredLanguages)?(userRes.data as any).preferredLanguages:[]), ...((userRes.data as any)?.englishLevel ? ["en"] : [])].map((x)=>normalizeJobLanguage(x)).filter((x):x is NonNullable<ReturnType<typeof normalizeJobLanguage>>=>Boolean(x))));
  // Use the same labels and aliases as the 54-market selector. Preserve explicit
  // non-registry ISO codes on existing accounts without widening their local feed.
  const normalizeCountryCode=(value:unknown)=>{
    const raw=String(value??"").trim().toUpperCase();
    return /^[A-Z]{2}$/.test(raw)?raw:resolveAfricaCountryCode(raw);
  };
  const userCountryCode=normalizeCountryCode((userRes.data as any)?.country);
  const activeCountryCode=scope==="africa"||scope==="countries"?null:userCountryCode;
  // Query the selected market before pagination. A global 600-row cap hid valid
  // local offers whenever other countries occupied the newest rows.
  const jobsRes = scope === "africa"
    ? await fetchAllActiveJobs(supabase)
    : scope === "countries"
      ? await fetchAllActiveJobs(supabase, targetCountryCodes)
      : activeCountryCode
        ? await fetchAllActiveJobs(supabase, [activeCountryCode])
        : await supabase.from("Job").select("*").eq("isActive", true).order("createdAt", { ascending: false }).limit(600);
  if (jobsRes.error) throw new Error(jobsRes.error.message);
  const fallbackJobIds=Array.from(new Set(((jobsRes.data as Job[])||[]).filter(j=>!j.sourcePublishedAt).map(j=>j.id)));
  const firstHarvestByJob=new Map<string,string>();
  const harvestPageSize=500;
  for(let index=0;index<fallbackJobIds.length;index+=75){
    const ids=fallbackJobIds.slice(index,index+75);
    for(let offset=0;;offset+=harvestPageSize){
      const {data,error}=await supabase.from("JobHarvestCapture").select("jobId,discoveredAt")
        .in("jobId",ids).order("discoveredAt",{ascending:true}).order("id",{ascending:true})
        .range(offset,offset+harvestPageSize-1);
      if(error)throw new Error(error.message);
      const rows=(data||[]) as Array<{jobId:string;discoveredAt:string}>;
      for(const row of rows){
        if(row.jobId&&row.discoveredAt&&!firstHarvestByJob.has(row.jobId))firstHarvestByJob.set(row.jobId,row.discoveredAt);
      }
      if(rows.length<harvestPageSize||ids.every(id=>firstHarvestByJob.has(id)))break;
    }
  }
  const experiences=(experiencesRes.data as Experience[])||[];const skills=(skillsRes.data as Skill[])||[];const education=(educationRes.data as Education[])||[];const yearsExperience=computeYearsExperience(experiences);
  type Unified={normalizedContent?:NormalizedContent|null;source:"discovery"|"recruiter";sourceId:string;countryCode:string|null;title:string;description:string;location:string|null;contractType:string|null;remoteMode:string|null;minExperienceYears:number|null;companyName:string|null;companyId:string|null;createdAt:string;publishedAt:string|null;firstHarvestAt:string|null;deadline:string|null;sourceUrl:string|null;sourcePlatform:string|null;applicationReady:boolean;applicationProfile:Record<string,unknown>;visualUrl:string|null;visualSource:string|null;applicationCheckedAt:string|null;sector:string|null;tags:string[];language?:string|null;languageRequirements?:string[]|null};
  const discovery=((jobsRes.data as Job[])||[]);
  const recruiter=((recruiterJobsRes.data as RecruiterJobRow[])||[]);
  let unified:Unified[]=[...discovery.filter(j=>j.opportunityType==="EMPLOI" || !j.opportunityType).map(j=>({source:"discovery" as const,sourceId:j.id,countryCode:(j as any).countryCode||null,normalizedContent:j.normalizedContent||null,title:j.title,description:j.description,location:j.location,contractType:j.contractType,remoteMode:j.remoteMode,minExperienceYears:j.minExperienceYears,companyName:null,companyId:j.companyId,createdAt:j.createdAt,publishedAt:j.sourcePublishedAt,firstHarvestAt:firstHarvestByJob.get(j.id)||null,deadline:j.deadline,sourceUrl:j.sourceUrl,sourcePlatform:j.source||null,applicationReady:j.applicationReady,applicationProfile:j.applicationProfile,visualUrl:j.visualUrl,visualSource:j.visualSource,applicationCheckedAt:j.applicationCheckedAt,sector:j.aiSector||null,languageRequirements:Array.isArray((j as any).languageRequirements)?((j as any).languageRequirements as unknown[]).filter((x):x is string=>typeof x==="string"):[],tags:[...(Array.isArray(j.aiSkills)?(j.aiSkills as unknown[]).filter((x):x is string=>typeof x==="string"):[]),...(Array.isArray((j as any).tags)?((j as any).tags as unknown[]).filter((x):x is string=>typeof x==="string"):[])],language:j.language||null})),...recruiter.map(j=>({source:"recruiter" as const,sourceId:j.id,countryCode:(j as any).countryCode||null,normalizedContent:null,title:j.title,description:j.description,location:j.location,contractType:j.contract,remoteMode:j.remoteMode,minExperienceYears:j.minExperienceYears,companyName:j.companyName,companyId:null,createdAt:j.createdAt,publishedAt:j.createdAt,firstHarvestAt:null,deadline:null,sourceUrl:j.sourceUrl,sourcePlatform:j.sourcePlatform||"JOBLY",applicationReady:j.applicationReady,applicationProfile:j.applicationProfile,visualUrl:j.visualUrl,visualSource:j.visualSource,applicationCheckedAt:j.applicationCheckedAt,sector:j.sector||null,tags:j.tags||[],language:j.language||null,languageRequirements:Array.isArray(j.languageRequirements)?j.languageRequirements:[]}))];
   // Market rule: "Afrique" is an international view, not a local view.
  // Never surface the user's home-country offers in the Africa feed, including Top matches.
  const isLocalCountryOffer = (job: Unified) => {
    if (!userCountryCode) return false;
    const explicit=normalizeCountryCode(job.countryCode);
    if (explicit) return explicit===userCountryCode;
    // A country name within a larger name is not evidence (Niger / Nigeria,
    // Congo / RD Congo). Match a full geographic component on legacy rows.
    return String(job.location??"").split(/[,;|·•/()\\]|\s+[-–—]\s+/)
      .some(component=>component.trim().length>2 && resolveAfricaCountryCode(component)===userCountryCode);
  };
  unified=unified.filter(j=>scope==="africa" ? !isLocalCountryOffer(j) : scope==="countries" ? targetCountryCodes.includes(normalizeCountryCode(j.countryCode)||"") : Boolean(activeCountryCode) ? normalizeCountryCode(j.countryCode)===activeCountryCode : true);
  unified=unified.map(job=>{const description=cleanJobDescription(job.description,job.title);const title=cleanJobTitle(job.title);const companyName=cleanCompanyName(job.companyName)||extractCompanyNameFromDescription(description);return {...job,title,description,companyName};});
  if(filterContract)unified=unified.filter(j=>normalize(j.contractType)===normalize(filterContract));if(filterCity)unified=unified.filter(j=>normalize(j.location).includes(normalize(filterCity)));if(filterRemote)unified=unified.filter(j=>normalize(j.remoteMode)===normalize(filterRemote));
  // Listing visibility is independent from application readiness: fresh source-only offers remain visible.
  // Direct application actions still require a verified email, phone, or application form.
  unified=unified.map(job=>{
    const contact=resolveApplicationContact(job.applicationProfile,job.description);
    return {
      ...job,
      applicationReady:Boolean(contact.email||contact.phone||job.applicationProfile?.applicationUrl||job.applicationProfile?.applyUrl),
      applicationProfile:{
        ...job.applicationProfile,
        ...(contact.email?{applicationEmail:contact.email}:{}),
        ...(contact.phone?{applicationPhone:contact.phone}:{}),
        ...(job.sourceUrl ? { sourceUrl: job.sourceUrl } : {}),
      },
    };
  });
  // Search must use the same employer as the resulting card. Discovery records
  // often have only a Company FK, with no name in their description.
  const companyIds=Array.from(new Set(unified.map(j=>j.companyId).filter(Boolean))) as string[];
  const companiesById=new Map<string,Company>();
  for(let start=0;start<companyIds.length;start+=75){
    const ids=companyIds.slice(start,start+75);
    const {data,error}=await supabase.from("Company").select("id,name,logoUrl,description,website,verified").in("id",ids);
    if(error)throw new Error(error.message);
    for(const company of (data||[]) as Company[])companiesById.set(company.id,company);
  }
  if(search){
    const needle=normalize(search);
    unified=unified.filter(job=>{
      const company=job.companyId?companiesById.get(job.companyId):undefined;
      return normalize(job.title).includes(needle)||normalize(job.companyName).includes(needle)||
        (!!company&&!isGenericCompanyName(company.name)&&normalize(company.name).includes(needle));
    });
  }
  const ranked=unified.map(job=>{
    const {matchPercent,confidence,breakdown}=adaptiveMatch(profile,yearsExperience,experiences,skills,education,job,preferredLanguages);
    const company=job.companyId?companiesById.get(job.companyId):undefined;
    const freshness=resolveEffectivePublicationDate({
      sourcePublishedAt:job.publishedAt,firstHarvestAt:job.firstHarvestAt,createdAt:job.createdAt,deadline:job.deadline,now:freshnessNowIso,
    });
    return {
      source:job.source,id:job.sourceId,countryCode:job.countryCode,normalizedContent:job.normalizedContent||null,
      title:job.title,description:job.description,location:job.location,contractType:job.contractType,remoteMode:job.remoteMode,
      minExperienceYears:job.minExperienceYears,createdAt:job.createdAt,
      publishedAt:freshness.effectivePublishedAt||job.createdAt,expirationAt:freshness.expiresAt,
      publicationDateEstimated:freshness.publicationDateEstimated,publicationDateSource:freshness.publicationDateSource,
      isVisible:freshness.visible,platformExpired:freshness.expiredByFreshness,deadlineExpired:freshness.expiredByDeadline,deadline:job.deadline,sourceUrl:job.sourceUrl,sourcePlatform:job.sourcePlatform,
      applicationReady:Boolean(job.applicationReady),applicationProfile:job.applicationProfile,
      applicationCheckedAt:job.applicationCheckedAt,visualUrl:company?.logoUrl||null,
      visualSource:company?.logoUrl?"COMPANY_LOGO":null,
      company:(company&&!isGenericCompanyName(company.name))
        ?{id:company.id,name:company.name,logoUrl:company.logoUrl,description:company.description,website:company.website,domain:companyDomain(company.website),verified:company.verified}
        :(!company&&job.companyName&&!isGenericCompanyName(job.companyName))
          ?{id:null,name:job.companyName,logoUrl:null,description:null,website:null,domain:null,verified:false}:null,
      matchPercent,matchConfidence:confidence,matchBreakdown:breakdown,feedScore:matchPercent,
    };
  }).sort((a,b)=>b.feedScore-a.feedScore||new Date(b.publishedAt).getTime()-new Date(a.publishedAt).getTime()||a.source.localeCompare(b.source)||a.id.localeCompare(b.id));
  // GET is read-only: expired offers are omitted from this response, never updated here.
  const visibleRanked=ranked.filter(job=>job.isVisible);
  const totalAvailable=visibleRanked.length;const start=(page-1)*limit;const results=visibleRanked.slice(start,start+limit).map(job=>{
    const platformExpired=job.platformExpired;
    const sourceDeadlineExpired=job.deadlineExpired;
    const expired=platformExpired || sourceDeadlineExpired;
    return {
      ...job,
      platformExpired,
      deadlineExpired:sourceDeadlineExpired,
      offerStatus:expired?"EXPIRED":"ACTIVE",
      applicationReady:expired?false:Boolean(job.applicationReady),
    };
  });const matchingCount=visibleRanked.reduce((count,job)=>count+(job.matchPercent>=50?1:0),0);
  // Opt-in only from the attributed native surface. Do not alter catalogue totals or scores.
  const remoteVersion=searchParams.get("remoteCard");
  const pilot=(remoteVersion==="af1" || remoteVersion==="af2" || (remoteVersion==="cm1" && activeCountryCode==="CM")) && page===1 && scope==="local" &&
    getAfricaCountry(activeCountryCode)!=null && !search && !filterContract && !filterCity && !filterRemote &&
    String((userRes.data as any)?.role||"").toUpperCase()==="TALENT";
  const remoteCM=pilot?await readRemoteCM(supabase,Date.now(),activeCountryCode??"").catch(()=>null):null;
  const partnerOffers=pilot && remoteVersion==="af2"?await readMarkets(supabase,activeCountryCode??"",Date.now()).catch(()=>[]):[];
  return NextResponse.json({...(partnerOffers.length?{partnerOffers}:{}),...(remoteCM?{remoteCM}:{}),totalAvailable,matchingCount,count:results.length,page,limit,hasMore:start+limit<totalAvailable,yearsExperience,preferredLanguages,jobs:results,market:{scope,countryCode:activeCountryCode,countryName:activeCountryCode?(getAfricaCountry(activeCountryCode)?.name||"Pays sélectionné"):null,userCountryCode,targetCountryCodes:scope==="countries"?targetCountryCodes:[]},matchingPolicy:{matchingThreshold:50,ordering:"match_then_publication",externalRequiresApplicationReady:false,directApplicationRequiredForApplyAction:true,sourceOnlyOffersAllowed:true}});
 }catch(error){return NextResponse.json({message:"Impossible de charger les offres."},{status:500});}
}
