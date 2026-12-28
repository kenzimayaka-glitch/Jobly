import { NextRequest } from "next/server";
import { adminClient } from "@/lib/server-auth";
import { enforceApiRateLimit } from "@/lib/server-security";
import { normalizeRecoveryEmail } from "@/lib/recovery-policy";
import { managedSessionAllowed } from "@/lib/managed-access-guard";
import { reply, nativeAuth, profileState, asTokens } from "@/lib/android-auth";
import { POST as legacyLogin } from "../username/login/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req:NextRequest) {
  if (!req.headers.get("content-type")?.startsWith("application/json")) return reply(415);
  try {
    const body = await req.clone().json();
    const id = typeof body?.username === "string" ? body.username.trim() : "";
    const password = body?.password;
    if (!id || id.length>254 || typeof password!=="string" || !password) return reply(400);
    const email = normalizeRecoveryEmail(id);
    if (!email) {
      // Preserve retired-alias checks, controlled migration of old handles
      // and managed activation. Never forward provider-specific error details.
      if (id.length>40) return reply(401);
      const response = await legacyLogin(req);
      if (!response.ok) return reply(response.status===429 ? 429 : response.status>=500 ? 503 : 401);
      const pair = await response.json();
      if (!pair.access_token || !pair.refresh_token) return reply(401);
      return reply(200,{access_token:pair.access_token,refresh_token:pair.refresh_token});
    }
    const db = adminClient();
    const limited = await enforceApiRateLimit(req,db,{scope:"identity-login",identity:email,
      accountWindows:[{limit:8,windowSeconds:600},{limit:30,windowSeconds:86400}],
      ipWindows:[{limit:50,windowSeconds:600}],requireIp:true});
    if (limited) return limited;
    // Authenticate directly with Auth before any profile lookup. The email is
    // never copied into a username and no user or role is created on login.
    const {client} = nativeAuth();
    const {data,error} = await client.auth.signInWithPassword({email,password});
    const {session,user} = data;
    if (!session) return reply(401);
    let keep = false;
    try {
      if (error || !user || normalizeRecoveryEmail(user.email)!==email ||
          !await managedSessionAllowed(db,user,session.access_token)) return reply(401);
      const profile = await profileState(db,user);
      if (!profile || profile.needsSetup) return reply(401);
      keep = true;
      return asTokens(session);
    } finally { if (!keep) await client.auth.signOut({scope:"local"}); }
  } catch { return reply(503); }
}
