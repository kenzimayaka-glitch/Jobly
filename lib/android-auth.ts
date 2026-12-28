import { NextResponse } from "next/server";
import { createClient, type User } from "@supabase/supabase-js";
import { adminClient } from "./server-auth";
import { literalIdentityPattern } from "./identity-query";
import { normalizeRecoveryEmail } from "./recovery-policy";
import { managedSessionAllowed, verifiedTokenSessionId } from "./managed-access-guard";

export function reply(status: number, body: Record<string, unknown> = {ok:false}) {
  return NextResponse.json(body, {status, headers: {
    "Cache-Control":"private, no-store", "X-Content-Type-Options":"nosniff"
  }});
}

export function nativeAuth() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const expected = process.env.VERCEL_ENV === "production"
    ? "https://mpoyaegtwtmhookdzqdy.supabase.co" : "https://ofqqrryamslxoqkklraw.supabase.co";
  if (!key || url !== expected) throw Error("Invalid Auth deployment");
  const client = createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  return {url,key,client};
}

export function asTokens(session: {access_token:string; refresh_token:string; expires_in:number}) {
  return reply(200, {access_token:session.access_token,refresh_token:session.refresh_token,expires_in:session.expires_in});
}

// Only call after Supabase Auth has authenticated this exact bearer.
export function verifiedGoogle(user: User, token: string) {
  const email = normalizeRecoveryEmail(user.email);
  if (!email || !user.email_confirmed_at || user.is_anonymous ||
      user.app_metadata?.jobly_activation_pending || user.app_metadata?.jobly_managed_v2 ||
      !verifiedTokenSessionId(token)) return false;
  try {
    const claims = JSON.parse(Buffer.from(token.split(".")[1],"base64url").toString("utf8"));
    return claims.sub === user.id && Array.isArray(claims.amr) &&
      claims.amr.some((item: {method?: string}) => item?.method === "oauth") &&
      user.identities?.some(i => i.provider === "google" && i.user_id === user.id &&
        i.identity_data?.email_verified === true && normalizeRecoveryEmail(i.identity_data?.email) === email) === true;
  } catch { return false; }
}

// Never join accounts by email alone. A fresh Auth shell, if present, can
// only be filled through complete-signup with the matching UUID and consent.
export async function profileState(db: ReturnType<typeof adminClient>, user: User) {
  const email = normalizeRecoveryEmail(user.email);
  if (!email || !user.email_confirmed_at || user.is_anonymous) return null;
  const fields = "id,email,authUserId,role,username,privacyAcceptedAt,aiWelcomeGrantedAt,aiWelcomeCredits";
  const [link, matches] = await Promise.all([
    db.from("User").select(fields).eq("authUserId",user.id).maybeSingle(),
    db.from("User").select(fields).ilike("email",literalIdentityPattern(email)).limit(2)
  ]);
  if (link.error || matches.error || !matches.data || matches.data.length > 1) return null;
  const row = matches.data[0];
  if (row && normalizeRecoveryEmail(row.email) !== email) return null;
  if (link.data) {
    if (!row || link.data.id !== row.id || row.authUserId !== user.id) return null;
    return {email,needsSetup:!row.username && !row.privacyAcceptedAt};
  }
  if (row && (row.id !== user.id || row.authUserId !== null || row.role !== "TALENT" ||
      row.username !== null || row.privacyAcceptedAt !== null || row.aiWelcomeGrantedAt !== null ||
      row.aiWelcomeCredits !== 0)) return null;
  return {email,needsSetup:true};
}

export async function verifySession(native: ReturnType<typeof nativeAuth>, token: string) {
  const result = await native.client.auth.getUser(token);
  const user = result.data.user;
  if (result.error || !user || user.is_anonymous || !verifiedTokenSessionId(token) ||
      !await managedSessionAllowed(adminClient(),user,token)) return null;
  return user;
}
