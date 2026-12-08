import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { adminClient } from "../../../../../lib/server-auth";
import {managedAccessAllowed,managedSessionAllowed} from "@/lib/managed-access-guard";
import {literalIdentityPattern} from "@/lib/identity-query";
import {JOBLY_IDENTITY_V2} from "@/lib/identity-v2";
import {MANAGED_ACTIVATION_ENABLED} from "@/lib/managed-activation-policy";
import {enforceApiRateLimit} from "@/lib/server-security";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const username = String(body.username || "").trim();
    const password = String(body.password || "");
    if (!username || !password) {
      return NextResponse.json({ message: "Username et mot de passe sont obligatoires." }, { status: 400 });
    }

    const supabaseAdmin = adminClient();
    const v2=JOBLY_IDENTITY_V2||MANAGED_ACTIVATION_ENABLED;
    if(v2){
      const limited=await enforceApiRateLimit(request,supabaseAdmin,{scope:"identity-login",identity:username.toLowerCase(),accountWindows:[{limit:8,windowSeconds:600},{limit:30,windowSeconds:86400}],ipWindows:[{limit:50,windowSeconds:600}],requireIp:true});
      if(limited)return limited;
      const alias=await supabaseAdmin.from("JoblyIdentityAlias").select("retiredAt").eq("normalized",username.toLowerCase()).maybeSingle();
      if(alias.error)throw Error("Vérification de l’identité indisponible.");
      if(alias.data?.retiredAt)return NextResponse.json({message:"Identifiant incorrect."},{status:401});
    }
    const pattern=literalIdentityPattern(username);
    const { data: currentMatch, error: lookupError } = await supabaseAdmin
      .from("User")
      .select("id,email,authUserId,username")
      .ilike("username", pattern)
      .maybeSingle();
    if (lookupError) throw new Error("Recherche du compte impossible.");

    let user = currentMatch;
    if (!user) {
      // Some legacy accounts kept the chosen identifier in displayName before
      // the dedicated username field existed. Only exact case-insensitive matches
      // are considered, and the identifier is written after password verification.
      const { data: legacyMatch, error: legacyLookupError } = await supabaseAdmin
        .from("User")
        .select("id,email,authUserId,username")
        .ilike("displayName", pattern)
        .is("username", null)
        .maybeSingle();
      if (legacyLookupError) throw new Error("Recherche du compte historique impossible.");
      user = legacyMatch;
    }

    if (!user?.email) {
      console.info("[auth/username/login] lookup_not_found");
      return NextResponse.json({ message: v2 ? "Identifiant incorrect." : "Username ou mot de passe incorrect.", ...(v2?{code:"IDENTIFIER_INCORRECT"}:{}) }, { status: 401 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) throw new Error("Supabase client non configuré.");

    const auth = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error: authError } = await auth.auth.signInWithPassword({ email: user.email, password });
    if (authError || !data.session || !data.user) {
      console.info("[auth/username/login] password_rejected");
      return NextResponse.json({ message: v2 && authError?.code==="invalid_credentials" ? "Mot de passe incorrect." : "Username ou mot de passe incorrect.", ...(v2&&authError?.code==="invalid_credentials"?{code:"PASSWORD_INCORRECT"}:{}) }, { status: 401 });
    }

    if (!(await managedAccessAllowed(supabaseAdmin,data.user)) || (data.user.app_metadata?.jobly_managed_v2===true && !(await managedSessionAllowed(supabaseAdmin,data.user,data.session.access_token)))) {
      await auth.auth.signOut({scope:"local"});
      return NextResponse.json({message:"Activation requise."},{status:403});
    }

    // Never attach a row that is already owned by another Supabase identity.
    if (user.authUserId && user.authUserId !== data.user.id) {
      console.warn("[auth/username/login] account_link_conflict");
      return NextResponse.json({ message: "Ce compte nécessite une vérification auprès du support JOBLY." }, { status: 409 });
    }

    const updates: Record<string, string> = {};
    if (!user.authUserId) updates.authUserId = data.user.id;
    if (!user.username) {
      const { data: usernameConflict, error: usernameConflictError } = await supabaseAdmin
        .from("User")
        .select("id")
        .ilike("username", pattern)
        .maybeSingle();
      if (usernameConflictError) throw new Error("Vérification de l'unicité du username impossible.");
      if (usernameConflict && usernameConflict.id !== user.id) {
        return NextResponse.json({ message: "Ce username est déjà utilisé. Choisis-en un autre." }, { status: 409 });
      }
      updates.username = username;
    }

    if (Object.keys(updates).length > 0) {
      updates.updatedAt = new Date().toISOString();
      const pendingUpdate = supabaseAdmin.from("User").update(updates).eq("id", user.id);
      const { data: claimed, error: claimError } = user.authUserId
        ? await pendingUpdate.eq("authUserId", user.authUserId).select("id").maybeSingle()
        : await pendingUpdate.is("authUserId", null).select("id").maybeSingle();
      if (claimError) throw new Error("Association du compte JOBLY impossible.");
      if (!claimed) {
        const { data: current, error: currentError } = await supabaseAdmin
          .from("User")
          .select("authUserId,username")
          .eq("id", user.id)
          .maybeSingle();
        if (
          currentError ||
          current?.authUserId !== data.user.id ||
          (typeof current.username !== "string" || current.username.toLowerCase() !== username.toLowerCase())
        ) {
          return NextResponse.json({ message: "Ce compte est déjà associé à une autre identité." }, { status: 409 });
        }
      }
    }

    console.info("[auth/username/login] success");
    return NextResponse.json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token },{headers:{"Cache-Control":"private, no-store"}});
  } catch (error) {
    return NextResponse.json(
      { message: "Connexion indisponible. Réessayez." },
      { status: 500 }
    );
  }
}
