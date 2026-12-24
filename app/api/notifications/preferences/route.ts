import { NextRequest,NextResponse } from "next/server";
import {adminClient,ensureUser,getAuthUser} from "@/lib/server-auth";
import {preferences,validPreferencePatch} from "@/lib/jobly-notifications";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const response=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(req:NextRequest){
  const auth=await getAuthUser(req);if(!auth)return response({error:"Session requise."},401);
  const db=adminClient(),user=await ensureUser(db,auth);
  const row=await db.from("JoblyNotificationPreference").select("settings").eq("userId",user.id).maybeSingle();
  if(row.error)return response({error:"Préférences indisponibles."},503);
  return response({preferences:preferences(row.data?.settings)});
}
export async function PATCH(req:NextRequest){
  const auth=await getAuthUser(req);if(!auth)return response({error:"Session requise."},401);
  const patch=await req.json().catch(()=>null);if(!validPreferencePatch(patch))return response({error:"Préférences invalides."},400);
  const db=adminClient(),user=await ensureUser(db,auth);
  const result=await db.rpc("jobly_patch_notification_preferences",{p_user:user.id,p_patch:patch});
  if(result.error)return response({error:"Enregistrement indisponible."},503);
  return response({preferences:preferences(result.data)});
}
