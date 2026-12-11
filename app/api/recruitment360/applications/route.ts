import {NextRequest,NextResponse} from "next/server";
import {adminClient,ensureUser,getAuthUser} from "../../../../lib/server-auth";
const READ_ROLES=["OWNER","HR","MANAGER","DELEGATE","JURY"];
const WRITE_ROLES=["OWNER","HR","MANAGER","DELEGATE"];
function reply(body:unknown,status=200){return NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}})}
async function allowedRecruitments(s:ReturnType<typeof adminClient>,userId:string,roles:string[]){
 const {data,error}=await s.from("RecruitmentRole").select("recruitmentId").eq("userId",userId).in("role",roles);
 if(error)throw new Error("ROLE_LOOKUP_FAILED");
 return [...new Set((data??[]).map(x=>String(x.recruitmentId)).filter(Boolean))];
}
async function canAttachDocument(s:ReturnType<typeof adminClient>,userId:string,applicationId:string){
 const ids=await allowedRecruitments(s,userId,WRITE_ROLES);
 if(!ids.length)return false;
 const {data:app,error:ae}=await s.from("Application").select("recruiterJobId").eq("id",applicationId).maybeSingle();
 if(ae)throw new Error("APPLICATION_LOOKUP_FAILED");
 if(!app?.recruiterJobId)return false;
 const {data:recruitments,error:re}=await s.from("Recruitment360").select("id").eq("recruiterJobId",app.recruiterJobId).in("id",ids).limit(1);
 if(re)throw new Error("RECRUITMENT_LOOKUP_FAILED");
 return Boolean(recruitments?.length);
}
export async function GET(req:NextRequest){
 const auth=await getAuthUser(req); if(!auth)return NextResponse.json({message:"Session requise."},{status:401});
 try{const s=adminClient(),u=await ensureUser(s,auth),rid=new URL(req.url).searchParams.get("recruitmentId");
  const allowed=await allowedRecruitments(s,u.id,READ_ROLES);
  if(rid!==null&&!allowed.includes(rid))return reply({message:"Accès refusé."},403);
  const ids=rid!==null?[rid]:allowed; if(!ids.length)return reply({applications:[]});
  const {data:r,error:rr}=await s.from("Recruitment360").select("id,recruiterJobId").in("id",ids);if(rr)throw new Error(rr.message);
  const jobs=(r??[]).map((x:any)=>x.recruiterJobId).filter(Boolean); if(!jobs.length)return reply({applications:[]}); const {data:apps,error:aerr}=await s.from("Application").select("id,userId,recruiterJobId,status,cvUrl,cvPhotoUrl,letterText,createdAt,updatedAt").in("recruiterJobId",jobs).order("updatedAt",{ascending:false});if(aerr)throw new Error(aerr.message);
  const aid=(apps??[]).map((a:any)=>a.id); const {data:assess,error:assessError}=aid.length?await s.from("RecruitmentApplicationAssessment").select("*").in("applicationId",aid):{data:[],error:null};
  const {data:short,error:shortError}=aid.length?await s.from("RecruitmentShortlist").select("*").in("applicationId",aid):{data:[],error:null};
  if(assessError||shortError)throw new Error("ASSESSMENT_LOOKUP_FAILED");
  const am=new Map((assess??[]).map((x:any)=>[x.applicationId,x]));const sm=new Map((short??[]).map((x:any)=>[x.applicationId,x]));
  return reply({applications:(apps??[]).map((a:any)=>({...a,assessment:am.get(a.id)??null,shortlist:sm.get(a.id)??null}))});
 }catch(e){return reply({message:"Impossible de charger les candidatures."},500)}
}
export async function POST(req:NextRequest){
 const auth=await getAuthUser(req);if(!auth)return NextResponse.json({message:"Session requise."},{status:401});
 try{const s=adminClient(),u=await ensureUser(s,auth),b=await req.json();
  if(b.action==="score"){const {data,error}=await s.rpc("recruitment360_lot3_score_application",{p_application_id:b.applicationId,p_actor_user_id:u.id});if(error)throw new Error(error.message);return NextResponse.json({assessment:data});}
  if(b.action==="shortlist"){const {data,error}=await s.rpc("recruitment360_lot3_set_shortlist",{p_application_id:b.applicationId,p_actor_user_id:u.id,p_status:b.status,p_reason:b.reason??null,p_defer_until:b.deferUntil??null,p_rank:b.rank??null});if(error)throw new Error(error.message);return NextResponse.json({shortlist:data});}
  if(b.action==="document"){if(typeof b.applicationId!=="string"||!b.applicationId||!b.kind||!b.url)throw new Error("DOCUMENT_FIELDS_REQUIRED");if(!(await canAttachDocument(s,u.id,b.applicationId)))return reply({message:"Accès refusé."},403);const {data,error}=await s.from("RecruitmentApplicationDocument").insert({applicationId:b.applicationId,kind:b.kind,url:b.url,fileName:b.fileName??null,mimeType:b.mimeType??null,fileSize:b.fileSize??null}).select().single();if(error)throw new Error(error.message);return NextResponse.json({document:data},{status:201});}
  throw new Error("ACTION_REQUIRED");
 }catch(e){const m=e instanceof Error?e.message:"Erreur.";return NextResponse.json({message:m},{status:m==="FORBIDDEN"?403:400})}
}