import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { literalIdentityPattern } from "@/lib/identity-query";
import { adminClient } from "@/lib/server-auth";
import { enforceApiRateLimit } from "@/lib/server-security";
import { assertPasswordNotPwned } from "@/lib/pwnedPasswords";
import { normalizeRecoveryEmail, isRecoveryCode, validateRecoveryPassword, RECOVERY_CODE_TTL_SECONDS, RECOVERY_GRANT_TTL_SECONDS } from "@/lib/recovery-policy";
import { sealRecoveryProof, openRecoveryProof, reserveRecoveryAttempt, consumeRecoveryProof, recoveryNonce, type RecoveryProof } from "@/lib/server-recovery";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Same authenticated challenge size for an unknown address and a known UUID.
const UNKNOWN_ACCOUNT = "00000000-0000-0000-0000-000000000000";
const COOKIE = "jobly_recovery_v2";
const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict" as const, path: "/api/auth/recovery" };
const generic = "Si les informations correspondent à un compte, vous recevrez un e-mail de récupération.";
const invalid = "Code invalide ou expiré. Demandez un nouveau code si nécessaire.";
function reply(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}
function withProof(response: NextResponse, proof: RecoveryProof, maxAge: number) {
  const sealed = sealRecoveryProof(proof);
  if (sealed.length > 3800) throw new Error("RECOVERY_PROOF_TOO_LARGE");
  response.cookies.set(COOKIE, sealed, { ...cookieOptions, maxAge });
  return response;
}
function clear(response: NextResponse) {
  response.cookies.set(COOKIE, "", { ...cookieOptions, maxAge: 0 });
  return response;
}
function nativeClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("RECOVERY_PROVIDER_UNAVAILABLE");
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
}

export async function POST(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_JOBLY_RECOVERY_CODE_ENABLED !== "true") return reply({ message: "La récupération par code n’est pas encore disponible. Utilisez le lien e-mail." }, 503);
  if (request.headers.get("origin") !== request.nextUrl.origin ||
      !request.headers.get("content-type")?.startsWith("application/json")) return reply({ message: "Requête non autorisée." }, 403);
  try {
    const body = await request.json();
    const db = adminClient();
    const provider = nativeClient();
    if (body.action === "request") {
      const email = normalizeRecoveryEmail(body.email);
      if (!email) return reply({ message: "Renseignez une adresse e-mail valide." }, 400);
      const identifier = typeof body.identifier === "string" ? body.identifier.trim().toLowerCase() : "";
      if (identifier.length > 40) return reply({ message: "Identifiant invalide." }, 400);
      const mode = body.mode === "identifier" ? "identifier" : "password";
      const limited = await enforceApiRateLimit(request, db, { scope: "recovery-request", identity: email, accountWindows: [{limit: 3, windowSeconds: 600}, {limit: 8, windowSeconds: 86400}], ipWindows: [{limit: 12, windowSeconds: 600}], requireIp: true });
      if (limited) return limited;
      const {data: rows, error: lookupError} = await db.from("User").select("authUserId,username,email").ilike("email", literalIdentityPattern(email)).limit(2);
      if (lookupError) throw new Error("RECOVERY_LOOKUP_UNAVAILABLE");
      const candidate = rows?.length === 1 && normalizeRecoveryEmail(rows[0].email) === email ? rows[0] : null;
      let verified = false;
      if (candidate?.authUserId && (!identifier || String(candidate.username || "").toLowerCase() === identifier)) {
        const found = await db.auth.admin.getUserById(candidate.authUserId);
        verified = !found.error && Boolean(found.data.user?.email_confirmed_at) && normalizeRecoveryEmail(found.data.user?.email) === email;
      }
      if (verified) {
        // Provider recovery template must contain {{ .Token }}. Existing link
        // remains available. No account creation and no password in this call.
        const sent=await provider.auth.resetPasswordForEmail(email, { redirectTo: request.nextUrl.origin + "/auth/reset-password" });
        if(sent.error) console.warn("JOBLY_RECOVERY_DELIVERY_UNCONFIRMED");
      }
      return withProof(reply({ message: generic }), { kind: "challenge", nonce: recoveryNonce(), email, mode, expiresAt: Date.now() + RECOVERY_CODE_TTL_SECONDS * 1000, userId: verified ? candidate?.authUserId : UNKNOWN_ACCOUNT }, RECOVERY_CODE_TTL_SECONDS);
    }
    if (body.action === "verify") {
      const proof = openRecoveryProof(request.cookies.get(COOKIE)?.value, "challenge");
      const nativeLink=process.env.NEXT_PUBLIC_SUPABASE_URL==="https://ofqqrryamslxoqkklraw.supabase.co" &&
        process.env.VERCEL_ENV!=="production" && proof?.mode==="password" && body.code===undefined &&
        typeof body.tokenHash==="string" && /^[a-fA-F0-9]{32,128}$/.test(body.tokenHash);
      if (!proof || (!nativeLink && !isRecoveryCode(body.code))) return reply({ message: invalid }, 400);
      const limited = await enforceApiRateLimit(request, db, { scope: "recovery-verify", identity: proof.email, accountWindows: [{limit: 5, windowSeconds: 600}, {limit: 10, windowSeconds: 86400}], ipWindows: [{limit: 30, windowSeconds: 600}], requireIp: true });
      if (limited) return limited;
      if (!(await reserveRecoveryAttempt(db, proof))) return clear(reply({message: invalid}, 429));
      if (!proof.userId || proof.userId === UNKNOWN_ACCOUNT) return reply({message: invalid}, 400);
      const { data, error } = nativeLink ? await provider.auth.verifyOtp({token_hash:body.tokenHash,type:"recovery"}) : await provider.auth.verifyOtp({ email: proof.email, token: body.code, type: "recovery" });
      if (error || !data.session || data.user?.id !== proof.userId) {
        if(data.session) await provider.auth.signOut({scope:"local"});
        return reply({message: invalid}, 400);
      }
      if (!(await consumeRecoveryProof(db, proof))) {
        await provider.auth.signOut({scope:"local"});
        return clear(reply({message: invalid}, 400));
      }
      if (proof.mode === "identifier") {
        const result = await db.from("User").select("username").eq("authUserId", proof.userId).maybeSingle();
        await provider.auth.signOut({ scope: "local" });
        if (result.error || !result.data?.username) return clear(reply({message: "Impossible de retrouver cet accès. Contactez l’assistance."}, 409));
        return clear(reply({ identifier: result.data.username }));
      }
      try { return withProof(reply({ verified: true }), { kind: "grant", nonce: recoveryNonce(), email: proof.email, mode: "password", userId: proof.userId, accessToken: data.session.access_token, refreshToken: data.session.refresh_token, expiresAt: Date.now() + RECOVERY_GRANT_TTL_SECONDS * 1000 }, RECOVERY_GRANT_TTL_SECONDS); } catch { await provider.auth.signOut({scope:"local"}); return clear(reply({message:"Service momentanément indisponible."},503)); }
    }
    if (body.action === "reset") {
      const grant = openRecoveryProof(request.cookies.get(COOKIE)?.value, "grant");
      if (!grant?.userId || !grant.accessToken || !grant.refreshToken || grant.mode !== "password") return clear(reply({message: "Autorisation expirée. Recommencez la récupération."}, 401));
      const limited = await enforceApiRateLimit(request, db, { scope: "recovery-reset", identity: grant.userId, accountWindows: [{limit: 5, windowSeconds: 600}], ipWindows: [{limit: 15, windowSeconds: 600}], requireIp: true });
      if (limited) return limited;
      if (Object.keys(body).sort().join(",") !== "action,confirmation,password" || typeof body.password !== "string" || body.password !== body.confirmation) return reply({message: "Les mots de passe ne correspondent pas."}, 400);
      const issue = validateRecoveryPassword(body.password);
      if (issue) return reply({message: issue}, 400);
      try { await assertPasswordNotPwned(body.password); }
      catch (error) { return reply({message: error instanceof Error ? error.message : "Vérification de sécurité indisponible."}, 400); }
      const session = await provider.auth.setSession({ access_token: grant.accessToken, refresh_token: grant.refreshToken });
      if (session.error || session.data.user?.id !== grant.userId || normalizeRecoveryEmail(session.data.user?.email) !== grant.email) {
        if(session.data.session) await provider.auth.signOut({scope:"local"});
        return clear(reply({message: "Autorisation expirée. Recommencez la récupération."}, 401));
      }
      if (!(await consumeRecoveryProof(db, grant))) {
        await provider.auth.signOut({scope:"local"});
        return clear(reply({message: "Autorisation déjà utilisée."}, 409));
      }
      const changed = await provider.auth.updateUser({ password: body.password });
      if (changed.error || changed.data.user?.id !== grant.userId) {
        await provider.auth.signOut({scope:"local"});
        return clear(reply({message: "Modification non confirmée. Recommencez la récupération."}, 409));
      }
      // Revoke Jobly device sessions and native refresh sessions. Existing JWTs
      // may remain valid until expiry; qualify the exact runtime and RLS guards.
      const owner = await db.from("User").select("id").eq("authUserId", grant.userId).maybeSingle();
      const deviceResult = owner.data?.id && !owner.error ? await db.from("UserDeviceSession").update({revokedAt: new Date().toISOString()}).eq("userId", owner.data.id).is("revokedAt", null) : null;
      const logout = await provider.auth.signOut({ scope: "global" });
      return clear(reply({ changed: true, revocationConfirmed: Boolean(deviceResult && !deviceResult.error && !logout.error) }));
    }
    return reply({message: "Action inconnue."}, 400);
  } catch {
    return reply({message: "Service momentanément indisponible. Réessayez."}, 503);
  }
}
