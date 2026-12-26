import { NextRequest, NextResponse } from "next/server";
import { adminClient } from "@/lib/server-auth";
import { calculateExplainableMatch } from "@/lib/opportunityAggregator";

import { loadInBatches, publicationHeaders, shareAvailable, stillDiscoverable } from "@/lib/talentPublication";

function years(rows:any[]){const starts=rows.map(x=>new Date(x.startDate).getTime()).filter(Number.isFinite);if(!starts.length)return 0;return Math.max(0,Math.floor((Date.now()-Math.min(...starts))/(1000*60*60*24*365)));}

export async function GET(_request:NextRequest,{params}:{params:Promise<{token:string}>}) {
 const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:publicationHeaders});
 const hidden=()=>json({message:"Partage indisponible."},404);
 try{
  const {token}=await params;const db=adminClient();
  const currentShare=()=>db.from("CVShare")
   .select("id,userId,jobId,source,jobTitleSnapshot,companyNameSnapshot,revokedAt,expiresAt")
   .eq("token",token).maybeSingle();
  const {data:share,error}=await currentShare();
  if(error)throw error;
  if(!share||!shareAvailable(share))return hidden();
  let job:any=null;
  if(share.jobId){
   if(share.source==="recruiter"){const r=await db.from("RecruiterJob").select("id,title,companyName,description,location,contract,remoteMode,minExperienceYears,sector,tags").eq("id",share.jobId).maybeSingle();if(r.error)throw r.error;job=r.data;}
   else {const r=await db.from("Job").select("id,title,description,location,contractType,remoteMode,minExperienceYears,aiSector,aiSkills,companyId").eq("id",share.jobId).maybeSingle();if(r.error)throw r.error;job=r.data?{...r.data,sector:r.data.aiSector,tags:r.data.aiSkills}:null;}
  }
  const result=async(talents:unknown[])=>{
   const latest=await currentShare();
   if(latest.error)throw latest.error;
   const row=latest.data;
   if(!row||!shareAvailable(row)||row.id!==share.id||row.userId!==share.userId||
      row.jobId!==share.jobId||row.source!==share.source)return hidden();
   return json({share:{jobTitle:row.jobTitleSnapshot,companyName:row.companyNameSnapshot},job,talents});
  };
  if(!job)return await result([]);
  const {data:profiles,error:profilesError}=await db.from("Profile").select("userId,firstName,lastName,headline,summary,location,targetRoles,preferredSectors,targetCities,contractPreferences,remotePreference,publicDiscoverable").eq("publicDiscoverable",true).neq("userId",share.userId).limit(250);
  if(profilesError)throw profilesError;
  const ids=(profiles||[]).map((p:any)=>p.userId);
  const [users,experiences,skills]=await Promise.all([
   loadInBatches<any>(ids,part=>db.from("User").select("id,firstName,lastName,displayName,profilePhotoUrl").in("id",part)),
   loadInBatches<any>(ids,part=>db.from("Experience").select("userId,startDate").in("userId",part)),
   loadInBatches<any>(ids,part=>db.from("Skill").select("userId,name").in("userId",part)),
  ]);
  const userBy=new Map<string,any>(users.map((u:any)=>[u.id,u]));const expBy=new Map<string,any[]>();for(const x of experiences){const a=expBy.get(x.userId)||[];a.push(x);expBy.set(x.userId,a);}const skillBy=new Map<string,string[]>();for(const x of skills){const a=skillBy.get(x.userId)||[];a.push(x.name);skillBy.set(x.userId,a);}
  const visible=await stillDiscoverable(db,ids);
  const talents=(profiles||[]).filter((p:any)=>visible.has(p.userId)).map((p:any)=>{const u=userBy.get(p.userId)||{};const e=expBy.get(p.userId)||[];const score=calculateExplainableMatch({targetRoles:p.targetRoles,targetCities:p.targetCities,contractPreferences:p.contractPreferences,remotePreference:p.remotePreference,preferredSectors:p.preferredSectors,skills:skillBy.get(p.userId)||[],experienceYears:years(e)},job);return{id:p.userId,name:[p.firstName,p.lastName].filter(Boolean).join(" ")||u.displayName||"Talent Jobly",headline:p.headline||"Profil professionnel",location:p.location||"",profilePhotoUrl:u.profilePhotoUrl||null,skills:(skillBy.get(p.userId)||[]).slice(0,6),experienceYears:years(e),matchPercent:score};}).sort((a,b)=>b.matchPercent-a.matchPercent).slice(0,12);
  return await result(talents);
 }catch{return json({message:"Impossible de charger les talents."},500);}
}
