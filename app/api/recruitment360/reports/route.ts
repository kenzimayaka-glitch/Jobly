import { NextRequest,NextResponse } from "next/server";
import { adminClient,ensureUser,getAuthUser } from "../../../../lib/server-auth";

function privateReply(status:number,body:unknown={ok:false}){
 return NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
}
export async function GET(req:NextRequest){
 const auth=await getAuthUser(req);if(!auth)return NextResponse.json({message:"Session requise."},{status:401});
 try{
  const s=adminClient(),u=await ensureUser(s,auth),rid=req.nextUrl.searchParams.get("recruitmentId"),aid=req.nextUrl.searchParams.get("applicationId");
  if(!rid)return NextResponse.json({message:"recruitmentId requis."},{status:400});
  if(aid){
   const {data:app,error:ae}=await s.from("Application").select("userId,recruiterJobId").eq("id",aid).maybeSingle();
   if(ae)throw new Error(ae.message);
   if(!app)return NextResponse.json({message:"Candidature introuvable."},{status:404});
   const {data:rec,error:re0}=await s.from("Recruitment360").select("id").eq("recruiterJobId",app.recruiterJobId).maybeSingle();
   if(re0)throw new Error(re0.message);
   if(!rec||rec.id!==rid)return NextResponse.json({message:"Candidature hors recrutement."},{status:404});
   if(req.nextUrl.searchParams.get("candidate")==="1"){
    if(!u.id || u.authUserId!==auth.id || app.userId!==u.id)return privateReply(403);
    const {data:reviews,error}=await s.from("RecruitmentReview")
      .select("id,applicationId,processRating,experienceRating,joblyRating,recommendation,comment,status")
      .eq("applicationId",aid).eq("recruitmentId",rid).eq("reviewerUserId",u.id).eq("reviewerRole","TALENT");
    return error?privateReply(503):privateReply(200,{reviews:reviews??[]});
   }
   const {data:roles,error:roleError}=await s.from("RecruitmentRole").select("role").eq("recruitmentId",rid).eq("userId",u.id);
   if(roleError)throw new Error(roleError.message);
   const recruiterAllowed=(roles??[]).some((x:any)=>["OWNER","HR","MANAGER","DELEGATE","JURY"].includes(x.role));
   const {data:me,error:meError}=await s.from("User").select("id").eq("id",u.id).eq("authUserId",auth.id).maybeSingle();
   if(meError)throw new Error(meError.message);
   const candidateAllowed=String(app.userId)===String(me?.id);
   if(!recruiterAllowed&&!candidateAllowed)return NextResponse.json({message:"FORBIDDEN"},{status:403});
   const {data:reviews,error}=await s.from("RecruitmentReview").select("*").eq("applicationId",aid).eq("visibleToCandidate",candidateAllowed&&!recruiterAllowed?true:true).order("createdAt",{ascending:false});
   if(error)throw new Error(error.message);
   let reportQuery=s.from("RecruitmentReport").select("*").eq("applicationId",aid);
   if(candidateAllowed&&!recruiterAllowed)reportQuery=reportQuery.eq("reportType","CANDIDATE");
   const {data:reports,error:re}=await reportQuery.order("generatedAt",{ascending:false});
   if(re)throw new Error(re.message);
   return NextResponse.json({reviews:reviews??[],reports:reports??[]});
  }
  const {data,error}=await s.rpc("recruitment360_lot7_list_reports",{p_recruitment_id:rid,p_actor_user_id:u.id});
  if(error)throw new Error(error.message);
  const {data:reviews,error:rv}=await s.from("RecruitmentReview").select("*").eq("recruitmentId",rid).order("createdAt",{ascending:false});
  if(rv)throw new Error(rv.message);
  return NextResponse.json({reports:data??[],reviews:reviews??[]});
 }catch(e){return NextResponse.json({message:e instanceof Error?e.message:"Erreur."},{status:500});}
}
export async function POST(req:NextRequest){
 const auth=await getAuthUser(req);if(!auth)return NextResponse.json({message:"Session requise."},{status:401});
 try{
  const s=adminClient(),u=await ensureUser(s,auth),b=await req.json();
  if(b.action==="candidateReview"){
   if(!u.id || !auth.id || u.authUserId!==auth.id)return privateReply(403);
   if(typeof b.applicationId!=="string" || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(b.applicationId) ||
     ![b.processRating,b.experienceRating,b.joblyRating].every(v=>Number.isInteger(v)&&v>=1&&v<=5) ||
     (b.recommendation!=null && typeof b.recommendation!=="boolean") ||
     (b.comment!=null && (typeof b.comment!=="string" || b.comment.length>2000)))return privateReply(400);
   const {data:app,error:lookup}=await s.from("Application").select("userId,recruitment360Status").eq("id",b.applicationId).maybeSingle();
   if(lookup)return privateReply(503);
   if(!app || app.userId!==u.id)return privateReply(403);
   if(!["REJECTED","HIRED","WITHDRAWN","OFFER_DECLINED"].includes(app.recruitment360Status))return privateReply(409);
   const {data,error}=await s.rpc("recruitment360_lot7_submit_review",{
    p_application_id:b.applicationId,p_actor_user_id:u.id,p_reviewer_role:"TALENT",
    p_process_rating:b.processRating,p_experience_rating:b.experienceRating,p_jobly_rating:b.joblyRating,
    p_recommendation:b.recommendation??null,p_comment:b.comment?.trim()||null
   });
   if(error)return privateReply(error.message==="FORBIDDEN"?403:409);
   const row=Array.isArray(data)?data[0]:data;
   if(!row?.id || row.applicationId!==b.applicationId || row.reviewerUserId!==u.id || row.reviewerRole!=="TALENT" || row.status!=="PENDING")return privateReply(502);
   return privateReply(200,{id:row.id,status:row.status});
  }
  if(b.action==="report"){
   const {data,error}=await s.rpc("recruitment360_lot7_generate_report",{p_recruitment_id:b.recruitmentId,p_actor_user_id:u.id,p_report_type:b.reportType??"RECRUITMENT",p_application_id:b.applicationId??null});
   if(error)throw new Error(error.message);return NextResponse.json({report:data},{status:201});
  }
  if(b.action==="review"){
   const {data,error}=await s.rpc("recruitment360_lot7_submit_review",{p_recruitment_id:b.recruitmentId,p_application_id:b.applicationId,p_actor_user_id:u.id,p_recommendation:b.recommendation,p_review_text:b.reviewText,p_visible_to_candidate:Boolean(b.visibleToCandidate)});
   if(error)throw new Error(error.message);return NextResponse.json({review:data},{status:201});
  }
  return NextResponse.json({message:"action invalide."},{status:400});
 }catch(e){const m=e instanceof Error?e.message:"Opération impossible.";return NextResponse.json({message:m},{status:m==="FORBIDDEN"?403:m.includes("REQUIRED")||m.includes("INVALID")||m.includes("SHORT")?400:409});}
}