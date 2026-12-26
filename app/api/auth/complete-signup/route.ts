import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { adminClient, getAuthUser } from "../../../../lib/server-auth";
import { canonicalJoblyIdentifier, JOBLY_IDENTITY_V2 } from "../../../../lib/identity-v2";
import {literalIdentityPattern} from "../../../../lib/identity-query";

// 15/09/2026 : seule l'unicité du username est exigée désormais — plus de
// contrainte de format à la création du compte (elle rejetait encore un
// username pourtant validé côté client/disponibilité, ce qui bloquait
// silencieusement "Commencer" pour tout username hors de l'ancien format).
function validUsername(value: string) { return value.trim().length > 0 && value.trim().length <= 40; }

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    if (!authUser) return NextResponse.json({ message: "Session requise après vérification de l'e-mail." }, { status: 401 });
    const body = await request.json();
    const firstName = String(body.firstName || "").trim();
    const lastName = String(body.lastName || "").trim();
    const email = String(body.email || authUser.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const country = String(body.country || "").trim().toUpperCase();
    let username = String(body.username || "").trim();
    if (!firstName || !lastName || !email || !phone || !country) return NextResponse.json({ message: "Nom, prénom, téléphone, e-mail et pays sont obligatoires." }, { status: 400 });
    if (!validUsername(username)) return NextResponse.json({ message: "Choisis un username (non vide, 40 caractères maximum)." }, { status: 400 });
    if (body.privacyAccepted !== true) return NextResponse.json({ message: "Tu dois accepter la politique de confidentialité pour créer ton compte." }, { status: 400 });
    if (authUser.email?.toLowerCase() !== email) return NextResponse.json({ message: "L'adresse e-mail vérifiée ne correspond pas à l'inscription." }, { status: 400 });

    const supabase = adminClient();
    const { data: existing, error: existingError } = await supabase.from("User").select("id,username").eq("authUserId", authUser.id).maybeSingle();
    if (existingError) throw new Error(existingError.message);
    // The hosted Auth trigger pre-creates only User(id = auth.uid, email).
    // Never claim an account by email alone, or grant credits over existing data.
    let pendingId:string|null=null;
    if (!existing && authUser.email_confirmed_at && JOBLY_IDENTITY_V2) {
      const {data:row,error}=await supabase.from("User")
        .select("id,authUserId,email,role,username,privacyAcceptedAt,aiWelcomeCredits,aiWelcomeGrantedAt")
        .eq("id",authUser.id).maybeSingle();
      if(error)throw new Error("Vérification de l'inscription indisponible.");
      if(row){
        if(row.id!==authUser.id || row.email!==email || row.authUserId!==null ||
          row.role!=="TALENT" || row.username!==null || row.privacyAcceptedAt!==null ||
          row.aiWelcomeGrantedAt!==null || row.aiWelcomeCredits!==0 ||
          authUser.app_metadata?.jobly_managed_v2 || authUser.app_metadata?.jobly_activation_pending)
          return NextResponse.json({message:"Compte déjà attribué ou modifié."},{status:409});
        pendingId=row.id;
      }
    }
    if (JOBLY_IDENTITY_V2) {
      if (!authUser.email_confirmed_at) return NextResponse.json({message:"E-mail non vérifié."},{status:403});
      if (existing?.username) {
        if (existing.username.toLowerCase() !== username.toLowerCase()) return NextResponse.json({message:"Cet identifiant historique est déjà configuré."},{status:409});
        username=existing.username;
      } else {
        const canonical=canonicalJoblyIdentifier(username);
        if (!canonical) return NextResponse.json({message:"Identifiant JOBLY invalide."},{status:400});
        username=canonical;
      }
    }
    const { data: conflict, error: conflictError } = await supabase.from("User").select("id").ilike("username", literalIdentityPattern(username)).maybeSingle();
    if (conflictError) throw new Error("Vérification de l'unicité du username impossible.");
    if (conflict && conflict.id !== existing?.id) {
      return NextResponse.json({ message: "Ce username est déjà utilisé. Choisis-en un autre." }, { status: 409 });
    }
    const now = new Date().toISOString();
    const payload = { authUserId: authUser.id, email, phone, firstName, lastName, displayName: username, username, country, privacyAcceptedAt: now, updatedAt: now };
    const welcomeFields = existing ? {} : { aiWelcomeCredits: 30, aiWelcomeGrantedAt: now };

    let userId = existing?.id;
    if(pendingId){
      const {data:claimed,error}=await supabase.from("User").update({...payload,...welcomeFields})
        .eq("id",pendingId).eq("email",email).is("authUserId",null).eq("role","TALENT")
        .is("username",null).is("privacyAcceptedAt",null).is("aiWelcomeGrantedAt",null)
        .eq("aiWelcomeCredits",0).select("id").maybeSingle();
      if(error?.code==="23505"||(!error&&claimed?.id!==pendingId))return NextResponse.json({message:"Compte ou identifiant déjà attribué."},{status:409});
      if(error)throw new Error("Finalisation de l'inscription indisponible.");
      userId=pendingId;
    } else if (userId) {
      const update=supabase.from("User").update(payload).eq("id",userId).eq("authUserId",authUser.id);
      const guarded=JOBLY_IDENTITY_V2?(existing?.username?update.eq("username",existing.username):update.is("username",null)):update;
      const {data:updated,error}=await guarded.select("id").maybeSingle();
      if(error?.code==="23505"||(!error&&!updated))return NextResponse.json({message:"Identifiant indisponible ou compte modifié. Réessayez."},{status:409});
      if(error)throw Error(error.message);
    } else {
      const { data, error } = await supabase.from("User").insert({ id: crypto.randomUUID(), ...payload, ...welcomeFields }).select("id").single(); if (error?.code === "23505") return NextResponse.json({message:"Cet identifiant ou ce compte est déjà utilisé."},{status:409}); if (error) throw new Error(error.message); userId = data.id;
    }
    const { data: profile } = await supabase.from("Profile").select("id").eq("userId", userId).maybeSingle();
    const profilePayload = { firstName, lastName, phone, country };
    if (profile) {
      const { error } = await supabase.from("Profile").update(profilePayload).eq("id", profile.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase.from("Profile").insert({ id: crypto.randomUUID(), userId, ...profilePayload });
      if (error) throw new Error(error.message);
    }
    return NextResponse.json({ ok: true, userId, username, profile: profilePayload });
  } catch (error) { return NextResponse.json({ message: error instanceof Error ? error.message : "Impossible de finaliser le compte." }, { status: 500 }); }
}
