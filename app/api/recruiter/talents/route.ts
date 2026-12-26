import { NextRequest, NextResponse } from "next/server";
import { adminClient, ensureUser, getAuthUser } from "../../../../lib/server-auth";
import { isEligibleSubscription } from "@/lib/billingLifecycleCore";
import { enforceApiRateLimit } from "@/lib/server-security";
import { loadInBatches, publicationHeaders, stillDiscoverable } from "@/lib/talentPublication";
export async function GET(req:NextRequest) {
 const json=(body:unknown,init:{status?:number}={})=>NextResponse.json(body,{...init,headers:publicationHeaders});
 try {
  const auth=await getAuthUser(req);
  if(!auth)return json({message:"Session requise."},{status:401});
  const sb=adminClient(),me=await ensureUser(sb,auth);
  const recruiter=await sb.from("RecruiterProfile").select("id").eq("userId",auth.id).maybeSingle();
  if(recruiter.error)throw new Error(recruiter.error.message);
  if(me.role!=="RECRUITER"&&me.role!=="ADMIN"&&!recruiter.data)return json({message:"Espace recruteur requis."},{status:403});
  const rateLimited=await enforceApiRateLimit(req,sb,{scope: "recruiter-talents", identity: auth.id, accountWindows: [{limit:30,windowSeconds:60},{limit:300,windowSeconds:3600}],ipWindows: [{limit:90,windowSeconds:60},{limit:900,windowSeconds:3600}], requireIp: true});
  if(rateLimited)return rateLimited;
  const params=new URL(req.url).searchParams;
  const pageText=params.get("nativePage");
  if(pageText!==null&&!/^[1-9][0-9]{0,4}$/.test(pageText))return json({message:"Page invalide."},{status:400});
  const page=Number(pageText||1), size=50, start=(page-1)*size;
  let profiles=sb.from("Profile").select("userId,firstName,lastName,headline,summary,location,publicDiscoverable").eq("publicDiscoverable",true);
  if(pageText!==null){
   const search=(params.get("search")||"").trim();
   if(search.length>100||/[^\p{L}\p{N}\p{M} ’'-]/u.test(search))return json({message:"Recherche invalide."},{status:400});
   const terms=search.split(/ +/).filter(Boolean);
   if(terms.length>6)return json({message:"Recherche trop longue."},{status:400});
   for(const word of terms)profiles=profiles.or(["firstName","lastName","headline","location"].map(key=>key+".ilike.*"+word+"*").join(","));
  }
  const p=await (pageText===null?profiles.limit(200):profiles.order("userId",{ascending:true}).range(start,start+size));
  if(p.error)throw new Error(p.error.message);
  const batch=pageText===null?(p.data||[]):(p.data||[]).slice(0,size);
  const meta=pageText===null?{}:{pagination:{page,hasPrevious:page>1,hasNext:(p.data||[]).length>size}};
  const ids=batch.map((x:any)=>x.userId);
  if(!ids.length)return json({count:0,talents:[],...meta});
  const now=new Date(), iso=now.toISOString();
  const [u,e,s,subs,promos]=await Promise.all([
   loadInBatches<any>(ids,part=>sb.from("User").select("id,displayName,profilePhotoUrl,executiveSummary,portfolioBusiness,advertisingVideoUrl,advertisingVideoDurationMs,pitchVideoUrl,pitchVideoDurationMs").in("id",part)),
   loadInBatches<any>(ids,part=>sb.from("Experience").select("userId,title,company,startDate,endDate").in("userId",part)),
   loadInBatches<any>(ids,part=>sb.from("Skill").select("userId,name,level").in("userId",part)),
   loadInBatches<any>(ids,part=>sb.from("Subscription").select("userId,planCode,status,currentPeriodEnd,trialEndsAt,createdAt").in("userId",part).eq("productType","TALENT").in("status", ["ACTIVE", "TRIAL"]).order("createdAt",{ascending:false})),
   loadInBatches<any>(ids,part=>sb.from("PromoRedemption").select("userid,grantedplan,startsat,endsat,revokedat").in("userid",part).eq("producttype","TALENT").is("revokedat",null).lte("startsat",iso).gt("endsat",iso)),
  ]);
  const visible=await stillDiscoverable(sb,ids);
  const users=new Map<string,any>(u.map((x:any)=>[x.id,x])),ex=new Map<string,any[]>(),skills=new Map<string,any[]>(),plans=new Map<string,string>();
  for(const x of e)((ex.get(x.userId)||ex.set(x.userId,[]).get(x.userId)!) as any[]).push(x);
  for(const x of s)((skills.get(x.userId)||skills.set(x.userId,[]).get(x.userId)!) as any[]).push(x);
  for(const promo of promos)if(promo.grantedplan==="PRO")plans.set(promo.userid,"PRO");
  for(const subscription of subs)if(!plans.has(subscription.userId)&&isEligibleSubscription(subscription, now.getTime()))plans.set(subscription.userId,subscription.planCode);
  const talents=batch.filter((profile:any)=>visible.has(profile.userId)).map((profile:any)=>{
   const user=users.get(profile.userId)||{},plan=plans.get(profile.userId)||"FREE";
   const isPaidMediaEligible=(plan==="PRO"||plan==="PREMIUM")&&!!user.advertisingVideoUrl;
   return{userId:profile.userId,name:[profile.firstName,profile.lastName].filter(Boolean).join(" ")||user.displayName||"Talent Jobly",headline:profile.headline||"Profil professionnel",summary:profile.summary||user.executiveSummary||"",location:profile.location||null,photoUrl:user.profilePhotoUrl||null,plan,topSkills:(skills.get(profile.userId)||[]).slice(0,6),experiences:(ex.get(profile.userId)||[]).slice(0,6),pitchVideoUrl:user.pitchVideoUrl||null,pitchVideoDurationMs:user.pitchVideoDurationMs||null,advertisingVideoUrl:isPaidMediaEligible?user.advertisingVideoUrl:null,advertisingVideoDurationMs:isPaidMediaEligible?user.advertisingVideoDurationMs:null,advertisingEligible: isPaidMediaEligible,portfolioBusiness:user.portfolioBusiness||{}};
  });
  return json({count:talents.length,talents,...meta});
 }catch{return json({message:"Impossible de charger Top Talent."},{status:500});}
}
