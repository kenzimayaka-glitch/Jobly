import {NextRequest,NextResponse} from "next/server";
import {adminClient,ensureUser,getAuthUser,getAuthSessionId} from "@/lib/server-auth";
import {fidPattern} from "@/lib/jobly-notifications";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const response=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(req:NextRequest) {
  const auth=await getAuthUser(req),session=getAuthSessionId(req);
  if(!auth||!session)return response({error:"Session requise."},401);
  const b=await req.json().catch(()=>null);
  if(typeof b?.fid!=="string"||!fidPattern.test(b.fid)||b.platform!=="android")return response({error:"Appareil invalide."},400);
  const db=adminClient(),user=await ensureUser(db,auth);
  const r=await db.rpc("jobly_bind_notification_device",{p_user:user.id,p_session:session,p_fid:b.fid});
  if(r.error||r.data!==true)return response({error:"Activation indisponible."},503);
  return response({ok:true});
}
export async function DELETE(req:NextRequest) {
  const auth=await getAuthUser(req),session=getAuthSessionId(req);
  if(!auth||!session)return response({error:"Session requise."},401);
  const db=adminClient(),user=await ensureUser(db,auth);
  const r=await db.from("JoblyNotificationDevice").delete().eq("userId",user.id).eq("sessionId",session);
  return r.error?response({error:"Désactivation indisponible."},503):response({ok:true});
}
