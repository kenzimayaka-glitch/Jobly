import { NextRequest, NextResponse } from "next/server";
import { adminClient, ensureUser, getAuthUser } from "../../../../lib/server-auth";
import { isEligibleSubscription } from "@/lib/billingLifecycleCore";
import { enforceApiRateLimit } from "@/lib/server-security";
export async function GET(req:NextRequest) {
 try {
  const auth=await getAuthUser(req);
  if(!auth)return NextResponse.json({message:"Session requise."},{status:401});
  const sb=adminClient(),me=await ensureUser(sb,auth);
  const recruiter=await sb.from("RecruiterProfile").select("id").eq("userId",auth.id).maybeSingle();
  if(recruiter.error)throw new Error(recruiter.error.message);
  if(me.role!=="RECRUITER"&&me.role!=="ADMIN"&&!recruiter.data)return NextResponse.json({message:"Espace recruteur requis."},{status:403});
  const rateLimited=await enforceApiRateLimit(req,sb,{scope: "recruiter-talents", identity: auth.id, accountWindows: [{limit:30,windowSeconds:60},{limit:300,windowSeconds:3600}],ipWindows: [{limit:90,windowSeconds:60},{limit:900,windowSeconds:3600}], requireIp: true});
  if(rateLimited)return rateLimited;
  const p=await sb.from("Profile").select("userId,firstName,lastName,headline,summary,location,publicDiscoverable").eq("publicDiscoverable",true).limit(200);
  if(p.error)throw new Error(p.error.message);
  const ids=(p.data||[]).map((x:any)=>x.userId);
  if(!ids.length)return NextResponse.json({count:0,talents:[]});
  const now=new Date(), iso=now.toISOString();
  const [u,e,s,subs,promos]=await Promise.all([
   sb.from("User").select("id,displayName,profilePhotoUrl,executiveSummary,portfolioBusiness,advertisingVideoUrl,advertisingVideoDurationMs,pitchVideoUrl,pitchVideoDurationMs").in("id",ids),
   sb.from("Experience").select("userId,title,company,startDate,endDate").in("userId",ids),
   sb.from("Skill").select("userId,name,level").in("userId",ids),
   sb.from("Subscription").select("userId,planCode,status,currentPeriodEnd,trialEndsAt,createdAt").in("userId",ids).eq("productType","TALENT").in("status", ["ACTIVE", "TRIAL"]).order("createdAt",{ascending:false}),
   sb.from("PromoRedemption").select("userid,grantedplan,startsat,endsat,revokedat").in("userid",ids).eq("producttype","TALENT").is("revokedat",null).lte("startsat",iso).gt("endsat",iso)
  ]);
  for(const x of [u,e,s,subs,promos])if(x.error)throw new Error(x.error.message);
  const users=new Map((u.data||[]).map((x:any)=>[x.id,x])),ex=new Map<string,any[]>(),skills=new Map<string,any[]>(),plans=new Map<string,string>();
  for(const x of e.data||[])((ex.get(x.userId)||ex.set(x.userId,[]).get(x.userId)!) as any[]).push(x);
  for(const x of s.data||[])((skills.get(x.userId)||skills.set(x.userId,[]).get(x.userId)!) as any[]).push(x);
  for(const promo of promos.data||[])if(promo.grantedplan==="PRO")plans.set(promo.userid,"PRO");
  for(const subscription of subs.data||[])if(!plans.has(subscription.userId)&&isEligibleSubscription(subscription, now.getTime()))plans.set(subscription.userId,subscription.planCode);
  const talents=(p.data||[]).map((profile:any)=>{
   const user=users.get(profile.userId)||{},plan=plans.get(profile.userId)||"FREE";
   const isPaidMediaEligible=(plan==="PRO"||plan==="PREMIUM")&&!!user.advertisingVideoUrl;
   return{userId:profile.userId,name:[profile.firstName,profile.lastName].filter(Boolean).join(" ")||user.displayName||"Talent Jobly",headline:profile.headline||"Profil professionnel",summary:profile.summary||user.executiveSummary||"",location:profile.location||null,photoUrl:user.profilePhotoUrl||null,plan,topSkills:(skills.get(profile.userId)||[]).slice(0,6),experiences:(ex.get(profile.userId)||[]).slice(0,6),pitchVideoUrl:user.pitchVideoUrl||null,pitchVideoDurationMs:user.pitchVideoDurationMs||null,advertisingVideoUrl:isPaidMediaEligible?user.advertisingVideoUrl:null,advertisingVideoDurationMs:isPaidMediaEligible?user.advertisingVideoDurationMs:null,advertisingEligible: isPaidMediaEligible,portfolioBusiness:user.portfolioBusiness||{}};
  });
  return NextResponse.json({count:talents.length,talents});
 }catch(e){return NextResponse.json({message:e instanceof Error?e.message:"Impossible de charger Top Talent."},{status:500});}
}
