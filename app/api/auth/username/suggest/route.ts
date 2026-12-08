import { NextRequest, NextResponse } from "next/server";
import { adminClient, getAuthUser } from "@/lib/server-auth";
import { enforceApiRateLimit } from "@/lib/server-security";
import { initialJoblyIdentifier, JOBLY_IDENTITY_V2 } from "@/lib/identity-v2";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST(request: NextRequest) {
  const reply=(data:Record<string,unknown>,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
  if(!JOBLY_IDENTITY_V2) return reply({message:"Fonction indisponible."},503);
  try {
    const auth=await getAuthUser(request);
    if(!auth?.email_confirmed_at) return reply({message:"Vérifiez d’abord votre adresse e-mail."},401);
    const db=adminClient();
    const limited=await enforceApiRateLimit(request,db,{scope:"identity-v2-suggest",identity:auth.id,accountWindows:[{limit:10,windowSeconds:600}],ipWindows:[{limit:40,windowSeconds:600}],requireIp:true});
    if(limited) return limited;
    const body=await request.json();
    const {data:own,error:ownError}=await db.from("User").select("id,username").eq("authUserId",auth.id).maybeSingle();
    if(ownError) throw new Error("IDENTITY_LOOKUP_FAILED");
    if(own?.username) return reply({identifier:own.username,existing:true});
    const name=typeof body.lastName==="string"?body.lastName:"";
    if(!initialJoblyIdentifier(name)) return reply({message:"Renseignez votre nom de famille en lettres latines."},400);
    for(let sequence=1;sequence<=100;sequence++){
      const identifier=initialJoblyIdentifier(name,sequence);
      if(!identifier) break;
      const {data,error}=await db.from("JoblyIdentityAlias").select("normalized").eq("normalized",identifier.toLowerCase()).limit(1);
      if(error) throw new Error("IDENTITY_LOOKUP_FAILED");
      if(!data?.length) return reply({identifier,existing:false});
    }
    return reply({message:"Choisissez un suffixe personnalisé."},409);
  } catch {return reply({message:"Attribution momentanément indisponible."},503);}
}
