import crypto from "node:crypto";
import { joblyFederatedSender } from "./jobly-fcm-wif";
import type { adminClient } from "./server-auth";
import { adaptiveMatch, computeYearsExperience } from "./job-compatibility";
import { cleanJobTitle,cleanJobDescription } from "./jobContent";
import { resolveEffectivePublicationDate } from "../supabase/functions/_shared/job-freshness";
import { eligibleMarket,isActiveOffer,countryCode,candidateLanguages,matchKey,qualifiesForMatchAlert,uuid,preferences,pushAllowed,safePush } from "./jobly-notifications";

type DB=ReturnType<typeof adminClient>;
type Source="recruiter"|"discovery";
type Scan={kind:"profile_recruiter"|"profile_discovery"|Source;entityId:string;cursor:string;revision:string;lease:string};
const limit=35;
const profileColumns="userId,headline,summary,location,targetRoles,targetCities,contractPreferences,remotePreference,preferredSectors,publicDiscoverable";
const recruiterColumns="id,recruiterUserId,title,description,location,countryCode,contract,remoteMode,minExperienceYears,sector,tags,languageRequirements,createdAt,status,applicationReady";
const discoveryColumns="id,title,description,location,countryCode,contractType,remoteMode,minExperienceYears,aiSector,aiSkills,tags,languageRequirements,createdAt,sourcePublishedAt,deadline,isActive,opportunityType,applicationReady";
function data<T>(r:{data:T|null;error:unknown}):T {if(r.error)throw Error("Notification query failed");return r.data as T;}
async function candidateContext(db:DB,profiles:any[]){
  const ids=profiles.map(x=>x.userId).filter((x:string)=>uuid.test(x));
  if(!ids.length)return [];
  const [users,ex,skills,edu]=await Promise.all([
    db.from("User").select("id,role,country,preferredLanguages,englishLevel").in("id",ids),
    db.from("Experience").select("userId,startDate,title,description").in("userId",ids),
    db.from("Skill").select("userId,name,level").in("userId",ids),
    db.from("Education").select("userId,degree,field").in("userId",ids),
  ]);
  const by=new Map((data(users)||[]).map(x=>[x.id,x]));
  const experiences=data(ex)||[], skillRows=data(skills)||[], education=data(edu)||[];
  return profiles.flatMap(profile=>{const user=by.get(profile.userId);if(!user||user.role!=="TALENT")return [];
    const experience=experiences.filter(x=>x.userId===user.id);
    return [{profile,user,experience,skills:skillRows.filter(x=>x.userId===user.id),education:education.filter(x=>x.userId===user.id)}];
  });
}
async function withHarvest(db:DB,source:Source,jobs:any[]){
  if(source==="recruiter")return jobs;
  const ids=jobs.filter(j=>!j.sourcePublishedAt).map(j=>j.id);
  // Same first-observed freshness rule as feed. Never treat a stale harvest as fresh.
  const first=new Map<string,string>();
  if(ids.length)for(let offset=0; ;offset+=500){
    const rows=data(await db.from("JobHarvestCapture").select("jobId,discoveredAt").in("jobId",ids).order("discoveredAt",{ascending:true}).order("id",{ascending:true}).range(offset,offset+499))||[];
    for(const row of rows)if(row.jobId&&row.discoveredAt&&!first.has(row.jobId))first.set(row.jobId,row.discoveredAt);
    if(rows.length<500||first.size===ids.length)break;
  }
  return jobs.map(j=>({...j,firstHarvestAt:first.get(j.id)||null}));
}
type Candidate=Awaited<ReturnType<typeof candidateContext>>[number];
function matchScoreFor(source:Source,job:any,candidate:Candidate){
  const title=cleanJobTitle(job.title),description=cleanJobDescription(job.description,title);
  const skills=[...(Array.isArray(job.aiSkills)?job.aiSkills:[]),...(Array.isArray(job.tags)?job.tags:[])].filter((x:any)=>typeof x==="string");
  return adaptiveMatch(candidate.profile,computeYearsExperience(candidate.experience),candidate.experience,candidate.skills,candidate.education,
     {...job,title,description,contractType:source==="recruiter"?job.contract:job.contractType,sector:job.sector||job.aiSector||null,tags:skills,
     languageRequirements:Array.isArray(job.languageRequirements)?job.languageRequirements.filter((x:any)=>typeof x==="string"):[]},candidateLanguages(candidate.user));
}
async function emitMatch(db:DB,source:Source,job:any,candidate:Candidate){
  if(!eligibleMarket(candidate.user,job)||!isActiveOffer(job,source)||!uuid.test(job.id))return;
  if(source==="recruiter" && job.recruiterUserId===candidate.user.id)return;
  const title=cleanJobTitle(job.title),score=matchScoreFor(source,job,candidate);
  if(!qualifiesForMatchAlert(score))return;
  // Do not recommend an already-applied listing to either side.
  const applied=data(await db.from("Application").select("id").eq("userId",candidate.user.id)
      .eq(source==="recruiter"?"recruiterJobId":"jobId",job.id).limit(1).maybeSingle());
  if(applied)return;
  const entity=matchKey(source,job.id,candidate.user.id);
  const en=candidateLanguages(candidate.user)[0]==="en";
  const scorePct=score.matchPercent;
  data(await db.rpc("jobly_match_notice",{p_recipient:candidate.user.id,p_type:"MATCH90_TALENT",p_entity:entity,p_title:en?"Highly compatible opportunity":"Offre hautement compatible",
   p_body:en?`${title} • ${scorePct}% compatibility. Review the offer before applying.`:`${title} • Compatibilité ${scorePct} %. Consultez l’offre avant de postuler.`,
   p_link:`/jobs/${job.id}?source=${source}`,p_payload:{offerId:job.id,source,score:scorePct,confidence:score.confidence},p_locale:en?"en":"fr"}));
  // Re-read the privacy gate immediately before notifying the owning recruiter.
  if(source==="recruiter"&&candidate.profile.publicDiscoverable===true&&uuid.test(job.recruiterUserId)){
    const current:any=data(await db.from("Profile").select("publicDiscoverable").eq("userId",candidate.user.id).maybeSingle());
    const ownerJob:any=data(await db.from("RecruiterJob").select("status,applicationReady,recruiterUserId").eq("id",job.id).maybeSingle());
    if(current?.publicDiscoverable!==true||ownerJob?.recruiterUserId!==job.recruiterUserId||ownerJob?.status!=="published"||ownerJob?.applicationReady!==true)return;
    data(await db.rpc("jobly_match_notice",{p_recipient:job.recruiterUserId,p_type:"MATCH90_RECRUITER",p_entity:entity,
      p_title:"Talent hautement compatible",p_body:`Un profil public présente une compatibilité de ${scorePct} % avec « ${title} ». Examinez le profil avant toute décision.`,
      p_link:"/recruiter/talents/profile?userId="+candidate.user.id,p_payload:{offerId:job.id,source:"recruiter",talentId:candidate.user.id,score:scorePct,confidence:score.confidence},p_locale:"fr"}));
  }
}
async function scanPage(db:DB,s:Scan,deadline:number){
  const source:Source=s.kind.includes("recruiter")?"recruiter":"discovery";
  const table=source==="recruiter"?"RecruiterJob":"Job", columns=source==="recruiter"?recruiterColumns:discoveryColumns;
  if(s.kind.startsWith("profile_")){
    const profile=data(await db.from("Profile").select(profileColumns).eq("userId",s.entityId).maybeSingle());
    if(!profile)return null;
    const contexts=await candidateContext(db,[profile]);if(!contexts.length)return null;
    const home=countryCode(contexts[0].user.country);if(!home)return null;
    let query=(db.from(table) as any).select(columns).eq("countryCode",home).order("id",{ascending:true}).limit(limit);
    if(s.cursor)query=query.gt("id",s.cursor);
    query=source==="recruiter"?query.eq("status","published").eq("applicationReady",true):query.eq("isActive",true);
    const jobs=await withHarvest(db,source,data<any[]>(await query)||[]);
    for(const [index,job] of jobs.entries()){
      if(Date.now()>=deadline){
        if(!index)throw Error("Scan budget exhausted");
        return jobs[index-1].id;
      }
      await emitMatch(db,source,job,contexts[0]);
    }
    return jobs.length===limit?jobs.at(-1).id:null;
  }
  const job=data<any>(await (db.from(table) as any).select(columns).eq("id",s.entityId).maybeSingle());
  if(!job)return null;
  const jobs=await withHarvest(db,source,[job]);if(!isActiveOffer(jobs[0],source))return null;
  let q=db.from("Profile").select(profileColumns).order("userId",{ascending:true}).limit(limit);
  if(s.cursor)q=q.gt("userId",s.cursor);
  const profiles=data(await q)||[];
  let last:string|null=null;
  for(const candidate of await candidateContext(db,profiles)){
    if(Date.now()>=deadline){
      if(!last)throw Error("Scan budget exhausted");
      return last;
    }
    await emitMatch(db,source,jobs[0],candidate);
    last=candidate.profile.userId;
  }
  return profiles.length===limit?profiles.at(-1)!.userId:null;
}
export async function runMatchNotifications(db:DB,deadline=Date.now()+24000){
  let processed=0,failed=0;
  while(processed+failed<12 && Date.now()<deadline){
  const rows=(data(await db.rpc("jobly_claim_match_scans",{p_limit:1}))||[]) as Scan[];
  if(!rows.length)break;
  for(const s of rows){
    try{
      const cursor=await scanPage(db,s,deadline);
      const where=db.from("JoblyMatchScan");
      const result=cursor?await where.update({cursor,lease:null,availableAt:new Date().toISOString(),updatedAt:new Date().toISOString()}).eq("kind",s.kind).eq("entityId",s.entityId).eq("revision",s.revision).eq("lease",s.lease)
        :await where.delete().eq("kind",s.kind).eq("entityId",s.entityId).eq("revision",s.revision).eq("lease",s.lease);
      if(result.error)throw Error("Queue lease");processed++;
    }catch{failed++;}
  }
  }
  return {processed,failed};
}

export async function currentMatchEligibility(db:DB,notice:any):Promise<{valid:boolean;ttl:number}>{
  if(notice.type==="JOBLY360_INTERVIEW_REMINDER"){
     const p=notice.actionPayload||{},row:any=data(await db.from("Application").select("status,interviewAt").eq("id",p.applicationId).eq("userId",notice.userId).maybeSingle());
     const remaining=row?.status==="INTERVIEW"&&Date.parse(row.interviewAt)===Date.parse(p.interviewAt)?Math.floor((Date.parse(row.interviewAt)-Date.now())/1000):0;
     return {valid:remaining>0,ttl:Math.max(0,Math.min(3600,remaining))};
  }
  if(notice.type==="JOBLY360_APPLICATION_DEADLINE"){
     const p=notice.actionPayload||{},row:any=data(await db.from("Job").select("isActive,deadline").eq("id",p.offerId).maybeSingle());
     const application:any=data(await db.from("Application").select("status").eq("id",p.applicationId).eq("userId",notice.userId).eq("jobId",p.offerId).maybeSingle());
     const remaining=["DISCOVERED","PREPARED","USER_REVIEW"].includes(application?.status)&&row?.isActive===true&&Date.parse(row.deadline)===Date.parse(p.deadline)?Math.floor((Date.parse(row.deadline)-Date.now())/1000):0;
     return {valid:remaining>0,ttl:Math.max(0,Math.min(3600,remaining))};
  }
  if(notice.type==="JOBLY360_BILLING_REMINDER"){
     const p=notice.actionPayload||{},row:any=data(await db.from("Subscription").select("status,currentPeriodEnd").eq("id",p.subscriptionId).eq("userId",notice.userId).maybeSingle());
     const remaining=["ACTIVE","TRIAL"].includes(row?.status)&&Date.parse(row.currentPeriodEnd)===Date.parse(p.periodEnd)?Math.floor((Date.parse(row.currentPeriodEnd)-Date.now())/1000):0;
     return {valid:remaining>0,ttl:Math.max(0,Math.min(3600,remaining))};
  }
  if(!["MATCH90_TALENT","MATCH90_RECRUITER"].includes(notice.type))return {valid:true,ttl:3600};
  const payload=notice.actionPayload||{},source=payload.source as Source;
  const talent=notice.type==="MATCH90_TALENT"?notice.userId:payload.talentId;
  if(!["recruiter","discovery"].includes(source)||!uuid.test(talent)||!uuid.test(payload.offerId))return {valid:false,ttl:0};
  const table=source==="recruiter"?"RecruiterJob":"Job",columns=source==="recruiter"?recruiterColumns:discoveryColumns;
  const [profile,job]=await Promise.all([
    db.from("Profile").select(profileColumns).eq("userId",talent).maybeSingle(),
    (db.from(table) as any).select(columns).eq("id",payload.offerId).maybeSingle()
  ]);
  const p=data<any>(profile),o=data<any>(job);
  if(!p||!o)return {valid:false,ttl:0};
  const jobs=await withHarvest(db,source,[o]),j=jobs[0];
  if(!isActiveOffer(j,source))return {valid:false,ttl:0};
  if(notice.type==="MATCH90_RECRUITER"&&(source!=="recruiter"||p.publicDiscoverable!==true||j.recruiterUserId!==notice.userId))return {valid:false,ttl:0};
  const c=(await candidateContext(db,[p]))[0];
  if(!c||!eligibleMarket(c.user,j)||!qualifiesForMatchAlert(matchScoreFor(source,j,c)))return {valid:false,ttl:0};
  const applied=data(await db.from("Application").select("id").eq("userId",talent)
    .eq(source==="recruiter"?"recruiterJobId":"jobId",j.id).limit(1).maybeSingle());
  if(applied)return {valid:false,ttl:0};
  const expires=resolveEffectivePublicationDate({sourcePublishedAt:source==="recruiter"?j.createdAt:j.sourcePublishedAt,firstHarvestAt:j.firstHarvestAt,createdAt:j.createdAt,deadline:j.deadline}).expiresAt;
  const expiry=Math.min(expires?Date.parse(expires):Infinity,j.deadline?Date.parse(j.deadline):Infinity);
  const ttl=Math.max(0,Math.min(3600,Math.floor((expiry-Date.now())/1000)));
  return {valid:ttl>0,ttl};
}
type Credential={project_id:string;client_email:string;private_key:string;token_uri?:string};
export function fcmCredential(raw:string|undefined):Credential|null{
  if(!raw)return null;
  try{
    const v=JSON.parse(raw);if(v.type!=="service_account"||v.project_id!=="jobly-276db"||
      typeof v.client_email!=="string"||!v.client_email.endsWith("@jobly-276db.iam.gserviceaccount.com")||
      typeof v.private_key!=="string"||!v.private_key.includes("BEGIN PRIVATE KEY"))return null;
    return v;
  }catch{return null;}
}
async function accessToken(c:Credential){
  const now=Math.floor(Date.now()/1000), enc=(v:unknown)=>Buffer.from(JSON.stringify(v)).toString("base64url");
  const body=enc({alg:"RS256",typ:"JWT"})+"."+enc({iss:c.client_email,scope:"https://www.googleapis.com/auth/firebase.messaging",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3500});
  const assertion=body+"."+crypto.sign("RSA-SHA256",Buffer.from(body),c.private_key).toString("base64url");
  const reply=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion}),signal:AbortSignal.timeout(9000)});
  if(!reply.ok)throw Error("FCM authorization unavailable");
  const result=await reply.json();if(typeof result.access_token!=="string")throw Error("FCM token unavailable");return result.access_token;
}
async function pushAccessToken(subject: string | null) {
  const mode=process.env.JOBLY_FCM_AUTH_MODE;
  if(mode==="vercel-wif")return joblyFederatedSender(subject);
  // Preserve existing deployments, but do not downgrade incomplete federation
  // settings, unrecognized modes or an explicit "disabled" to JSON credentials.
  if(mode || process.env.JOBLY_FCM_WIF_PROJECT_NUMBER || process.env.JOBLY_FCM_WIF_PROJECT_ID)return null;
  const c=fcmCredential(process.env.JOBLY_FCM_SERVICE_ACCOUNT_JSON);
  return c ? accessToken(c) : null;
}

// Keep a small claim size so a slow provider does not tie up the whole queue.
// Each SQL lease lasts three minutes. The cron stops well before that.
const batchSize=4;
const maxBatches=25;
const sendWindowMs=10000;
type Delivery={
  notificationId:string;fid:string;userId:string;sessionId:string;lease:string;attempts:number;
};
type DeliveryNotice={
  id:string;userId:string;type:string;readAt:string|null;
  channels:string[];locale:string;actionPayload?:Record<string,unknown>|null;
};
type Outcome="sent"|"skipped"|"failed"|"throttled"|"deferred"|"uncertain";

async function deliverPush(db:DB,row:Delivery,token:string,deadline:number):Promise<Outcome>{
  const finish=async(state:string,extra:Record<string,unknown>={})=>{
    const r=await db.from("JoblyPushDelivery").update({state,lease:null,...extra})
      .eq("notificationId",row.notificationId).eq("fid",row.fid).eq("lease",row.lease);
    if(r.error)throw Error("Delivery state unavailable");
  };
  const defer=async()=>{
    // No request was sent. Return this claim without consuming a retry.
    await finish("pending",{attempts:row.attempts-1,availableAt:new Date().toISOString()});
    return "deferred" as const;
  };
  try{
    if(Date.now()+sendWindowMs>=deadline)return await defer();
    const notice=data<DeliveryNotice|null>(await db.from("Notification").select("id,userId,type,channels,locale,readAt,actionPayload")
      .eq("id",row.notificationId).eq("userId",row.userId).maybeSingle());
    if(!notice||notice.readAt){await finish("skipped");return "skipped";}
    if(notice.type.startsWith("MATCH90_")){
      const recent=await db.from("JoblyPushDelivery").select("notificationId",{count:"exact",head:true})
        .eq("fid",row.fid).eq("userId",row.userId).eq("state","sent").in("notificationType",["MATCH90_TALENT","MATCH90_RECRUITER"])
        .gte("sentAt",new Date(Date.now()-3600000).toISOString());
      if(recent.error)throw Error("Delivery throttle unavailable");
      if((recent.count||0)>0){await finish("skipped");return "skipped";}
    }
    const validity=await currentMatchEligibility(db,notice);
    if(!validity.valid){await finish("skipped");return "skipped";}
    // Revalidate the binding, account, consent, unread flag and lease after
    // eligibility checks, even for devices already seen in a previous batch.
    const [device,session,pref,latest,claim]=await Promise.all([
      db.from("JoblyNotificationDevice").select("fid").eq("fid",row.fid).eq("userId",row.userId).eq("sessionId",row.sessionId).maybeSingle(),
      db.from("UserDeviceSession").select("revokedAt").eq("authSessionId",row.sessionId).eq("userId",row.userId).maybeSingle(),
      db.from("JoblyNotificationPreference").select("settings").eq("userId",row.userId).maybeSingle(),
      db.from("Notification").select("id,userId,type,channels,locale,readAt").eq("id",row.notificationId).eq("userId",row.userId).maybeSingle(),
      db.from("JoblyPushDelivery").select("lease").eq("notificationId",row.notificationId).eq("fid",row.fid)
        .eq("state","sending").eq("lease",row.lease).maybeSingle(),
    ]);
    if(!row.lease||data(claim)?.lease!==row.lease)return "skipped";
    const d=data(device),s=data(session),p=data(pref),n=data(latest);
    if(!d||!s||s.revokedAt||!n||n.readAt||n.type!==notice.type||!pushAllowed(preferences(p?.settings),n)){
      await finish("skipped");return "skipped";
    }
    if(Date.now()+sendWindowMs>=deadline)return await defer();
    const content=safePush(n.locale);
    const r=await fetch("https://fcm.googleapis.com/v1/projects/jobly-276db/messages:send",{
      method:"POST",redirect:"error",cache:"no-store",
      headers:{"Authorization":`Bearer ${token}`,"Content-Type":"application/json"},
      body:JSON.stringify({message:{fid:row.fid,data:{id:n.id,title:content.title,body:content.body},
        android:{priority:"HIGH",ttl:String(validity.ttl)+"s",collapse_key:"jobly-account-updates"}}}),
      signal:AbortSignal.timeout(8000)
    });
    if(r.ok){
      const at=new Date().toISOString();
      await finish("sent",{sentAt:at});
      await db.from("Notification").update({pushSentAt:at}).eq("id",n.id).is("pushSentAt",null);
      return "sent";
    }
    const result=await r.json().catch(()=>null);
    if(r.status===404&&Array.isArray(result?.error?.details)&&result.error.details.some((d:any)=>d?.errorCode==="UNREGISTERED")){
      await db.from("JoblyNotificationDevice").delete().eq("fid",row.fid).eq("userId",row.userId).eq("sessionId",row.sessionId);
    }
    const retry=(r.status===429||r.status>=500)&&row.attempts<6;
    await finish(retry?"pending":"failed",{availableAt:new Date(Date.now()+Math.min(3600,60*2**row.attempts)*1000).toISOString()});
    return r.status===429||r.status===401||r.status===403?"throttled":"failed";
  }catch{
    // An ambiguous delivery stays leased. Never immediately replay it.
    return "uncertain";
  }
}

export async function runPushNotifications(db:DB,subject:string|null=null,deadline=Date.now()+55000){
  let sent=0,failed=0,skipped=0,deferred=0,claimed=0,batches=0;
  const summary=(stop:"drained"|"limit"|"deadline"|"provider"|"claim-error")=>({
    enabled:true,sent,failed,skipped,deferred,claimed,batches,stop,
    // A short claim means no further eligible rows were observed at that instant.
    // This flag is not an estimate of queue size or a delivery guarantee.
    mayHaveMore:stop!=="drained",
  });
  if(Date.now()+sendWindowMs+14000>=deadline)return summary("deadline");
  const token=await pushAccessToken(subject);
  if(!token)return {enabled:false,sent:0,failed:0};
  while(batches<maxBatches){
    if(Date.now()+sendWindowMs>=deadline)return summary("deadline");
    let claims:Delivery[];
    try{
      claims=data<Delivery[]>(await db.rpc("jobly_claim_push",{p_limit:batchSize}))||[];
    }catch{return summary("claim-error");}
    if(!claims.length)return summary("drained");
    batches++;
    claimed+=claims.length;
    // Independent devices can run in parallel. Serialize each installation
    // to preserve its one-per-hour match throttle and observe revocations.
    const groups=new Map<string,Delivery[]>();
    for(const row of claims){
      const group=groups.get(row.fid)??[];
      group.push(row);groups.set(row.fid,group);
    }
    let blocked=false;
    await Promise.all([...groups.values()].map(async group=>{
      for(const row of group){
        const outcome=await deliverPush(db,row,token,blocked?0:deadline);
        if(outcome==="sent")sent++;
        else if(outcome==="skipped")skipped++;
        else if(outcome==="deferred")deferred++;
        else{
          failed++;
          if(outcome==="throttled"||outcome==="uncertain")blocked=true;
        }
      }
    }));
    if(blocked)return summary("provider");
    if(deferred)return summary("deadline");
    if(claims.length<batchSize)return summary("drained");
  }
  return summary("limit");
}
