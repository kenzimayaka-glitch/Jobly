import { NextRequest, NextResponse } from "next/server";
import { adminClient, ensureUser, getAuthUser } from "@/lib/server-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await getAuthUser(request);
  if (!auth) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });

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

  if (error) return NextResponse.json({ error: "Notifications indisponibles." }, { status: 500 });
  return NextResponse.json({ notifications: data || [], count: data?.length || 0 },{headers:{"Cache-Control":"no-store, private"}});
}

export async function PATCH(request:NextRequest){
  const auth=await getAuthUser(request);
  if(!auth)return NextResponse.json({error:"Authentification requise."},{status:401});
  const body=await request.json().catch(()=>null);
  if(typeof body?.id!=="string"||body.id.length<1||body.id.length>128)return NextResponse.json({error:"Notification invalide."},{status:400});
  const db=adminClient();const user=await ensureUser(db,auth);
  const {data,error}=await db.from("Notification").update({readAt:new Date().toISOString()}).eq("userId",user.id).eq("id",body.id).is("readAt",null).select("id,readAt").maybeSingle();
  if(error)return NextResponse.json({error:"Lecture non enregistrée."},{status:500});
  if(data)return NextResponse.json({notification:data},{headers:{"Cache-Control":"no-store, private"}});
  const existing=await db.from("Notification").select("id,readAt").eq("userId",user.id).eq("id",body.id).maybeSingle();
  if(existing.error)return NextResponse.json({error:"Lecture non enregistrée."},{status:500});
  if(!existing.data)return NextResponse.json({error:"Notification introuvable."},{status:404});
  return NextResponse.json({notification:existing.data},{headers:{"Cache-Control":"no-store, private"}});
}
