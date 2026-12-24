import { NextRequest, NextResponse } from "next/server";
import { adminClient, ensureUser, getAuthUser } from "@/lib/server-auth";
import {currentMatchEligibility} from "@/lib/jobly-notification-worker";
import {notificationDestination} from "@/lib/notification-navigation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});

export async function GET(request: NextRequest) {
  const auth = await getAuthUser(request);
  if (!auth) return reply({ error: "Authentification requise." },401);

  const db = adminClient();
  const user = await ensureUser(db, auth);
  const rawLimit=Number(request.nextUrl.searchParams.get("limit")||30);
  const limit=Number.isFinite(rawLimit)?Math.min(Math.max(Math.trunc(rawLimit),1),50):30;

  const { data, error } = await db
    .from("Notification")
    .select("id,type,title,body,link,entityId,readAt,createdAt,actionType,actionPayload")
    .eq("userId", user.id)
    .order("createdAt", { ascending: false })
    .limit(limit);

  if (error) return reply({ error: "Notifications indisponibles." },500);
  return reply({ notifications: data || [], count: data?.length || 0 });
}

export async function PATCH(request:NextRequest){
  const auth=await getAuthUser(request);
  if(!auth)return reply({error:"Authentification requise."},401);
  const body=await request.json().catch(()=>null);
  if(typeof body?.id!=="string"||!UUID.test(body.id))return reply({error:"Notification invalide."},400);
  const db=adminClient();const user=await ensureUser(db,auth);
  let destination:string|null=null,stale=false;
  if(body.open===true){
    const target=await db.from("Notification").select("id,userId,type,link,actionPayload").eq("userId",user.id).eq("id",body.id).maybeSingle();
    if(target.error)return reply({error:"Notification indisponible."},503);
    if(!target.data)return reply({error:"Notification introuvable."},404);
    try{const current=await currentMatchEligibility(db,target.data);stale=!current.valid;destination=current.valid?notificationDestination(target.data.link):null;}
    catch{return reply({error:"Vérification de l’offre indisponible."},503);}
  }
  const {data,error}=await db.from("Notification").update({readAt:new Date().toISOString()}).eq("userId",user.id).eq("id",body.id).is("readAt",null).select("id,readAt").maybeSingle();
  if(error)return reply({error:"Lecture non enregistrée."},500);
  if(data)return reply({notification:data,...(body.open===true?{destination,stale}:{})});
  const existing=await db.from("Notification").select("id,readAt").eq("userId",user.id).eq("id",body.id).maybeSingle();
  if(existing.error)return reply({error:"Lecture non enregistrée."},500);
  if(!existing.data)return reply({error:"Notification introuvable."},404);
  return reply({notification:existing.data,...(body.open===true?{destination,stale}:{})});
}
