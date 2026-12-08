import { NextRequest, NextResponse } from "next/server";
import { adminClient, getAuthUser } from "@/lib/server-auth";
import {literalIdentityPattern} from "@/lib/identity-query";
import {JOBLY_IDENTITY_V2,canonicalJoblyIdentifier} from "@/lib/identity-v2";
import {MANAGED_ACTIVATION_ENABLED} from "@/lib/managed-activation-policy";
import {enforceApiRateLimit} from "@/lib/server-security";

// Un username est unique quelle que soit sa casse ou ses espaces superflus :
// "Kenzi", "KENZI" et " kenzi " désignent le même identifiant. On normalise
// donc systématiquement en trim()+toLowerCase() avant toute comparaison, et
// on interroge la base avec `ilike` (insensible à la casse) en plus de la
// normalisation côté serveur, en filet de sécurité.
// 15/09/2026 : seule l'unicité est vérifiée désormais — plus de contrainte de
// format sur le username (voir lib/auth.ts pour le même changement côté client).
const USERNAME_SANE = (value: string) => value.length > 0 && value.length <= 40;

export async function GET(request: NextRequest) {
  try {
    const raw = request.nextUrl.searchParams.get("username") || "";
    const username = raw.trim().toLowerCase();

    if (!USERNAME_SANE(username)) {
      return NextResponse.json({ available: false, reason: "format" });
    }

    const supabase = adminClient();
    if(JOBLY_IDENTITY_V2||MANAGED_ACTIVATION_ENABLED){
      const auth=await getAuthUser(request);
      if(!auth?.email_confirmed_at)return NextResponse.json({message:"Vérification e-mail requise."},{status:401,headers:{"Cache-Control":"no-store"}});
      const limited=await enforceApiRateLimit(request,supabase,{scope:"identity-availability",identity:auth.id,accountWindows:[{limit:60,windowSeconds:600}],ipWindows:[{limit:100,windowSeconds:600}],requireIp:true});
      if(limited)return limited;
      const own=await supabase.from("User").select("id,username").eq("authUserId",auth.id).maybeSingle();
      if(own.error)throw Error("Vérification indisponible.");
      if(own.data?.username?.toLowerCase()===username)return NextResponse.json({available:true,reason:null},{headers:{"Cache-Control":"no-store"}});
      if(!canonicalJoblyIdentifier(username))return NextResponse.json({available:false,reason:"format"},{headers:{"Cache-Control":"no-store"}});
      const reserved=await supabase.from("JoblyIdentityAlias").select("normalized").eq("normalized",username).maybeSingle();
      if(reserved.error)throw Error("Vérification indisponible.");
      if(reserved.data)return NextResponse.json({available:false,reason:"taken"},{headers:{"Cache-Control":"no-store"}});
    }
    const { data, error } = await supabase
      .from("User")
      .select("id")
      .ilike("username", literalIdentityPattern(username))
      .maybeSingle();
    if (error) throw new Error(error.message);

    return NextResponse.json({ available: !data, reason: data ? "taken" : null });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Vérification impossible." },
      { status: 500 }
    );
  }
}
