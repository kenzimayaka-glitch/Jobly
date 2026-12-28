import { NextRequest } from "next/server";
import { adminClient } from "@/lib/server-auth";
import { enforceApiRateLimit } from "@/lib/server-security";
import { asTokens, nativeAuth, profileState, reply, verifiedGoogle, verifySession } from "@/lib/android-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const encoded32 = (v:unknown):v is string => typeof v==="string" && /^[a-zA-Z0-9_-]{43}$/.test(v);
const opaque = (v:unknown):v is string => typeof v==="string" && /^[a-zA-Z0-9._~-]{8,2048}$/.test(v);

export async function POST(req: NextRequest) {
  if (!req.headers.get("content-type")?.startsWith("application/json")) return reply(415);
  try {
    const body = await req.json();
    const action = body?.action;
    if (!["start","exchange","refresh","logout"].includes(action)) return reply(400);
    const db = adminClient();
    const auth = nativeAuth();
    if (action==="logout") {
      const token = req.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
      if (!token || !await verifySession(auth,token)) return reply(401);
      const revoked = await db.auth.admin.signOut(token,"local");
      return revoked.error ? reply(503) : reply(200,{ok:true});
    }
    const limited = await enforceApiRateLimit(req,db,{scope:"android-session-"+action,
      requireIp:true,ipWindows:[{limit:action==="refresh"?100:40,windowSeconds:600}]});
    if (limited) return limited;
    if (action==="start") {
      if (!encoded32(body.state) || !encoded32(body.challenge)) return reply(400);
      // The app owns the state and verifier. Neither the callback origin nor
      // requested provider/scopes are selectable by untrusted request data.
      const location = new URL("/auth/v1/authorize",auth.url);
      location.search = new URLSearchParams({
        provider:"google",
        redirect_to:"com.jobly.android://oauth/callback?state="+body.state,
        code_challenge:body.challenge, code_challenge_method:"s256"
      }).toString();
      return reply(200,{url:location.href});
    }
    const exchange = action==="exchange";
    if (exchange ? !opaque(body.code) || typeof body.verifier!=="string" ||
        !/^[a-zA-Z0-9._~-]{43,128}$/.test(body.verifier) : !opaque(body.refresh_token)) return reply(400);
    const grant = exchange ? "pkce" : "refresh_token";
    const response = await fetch(auth.url+"/auth/v1/token?grant_type="+grant,{
      method:"POST",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000),
      headers:{"Content-Type":"application/json",apikey:auth.key},
      body:JSON.stringify(exchange ? {auth_code:body.code,code_verifier:body.verifier} : {refresh_token:body.refresh_token})
    });
    if (!response.ok) return reply(response.status===429?429:response.status>=500?503:401);
    const session = await response.json();
    if (!opaque(session?.refresh_token) || typeof session?.access_token!=="string" ||
        !Number.isSafeInteger(session.expires_in) || session.expires_in<=0) return reply(401);
    const token = session.access_token;
    let keep = false;
    try {
      const user = await verifySession(auth,token);
      if (!user || user.id!==session.user?.id) return reply(401);
      if (exchange && !verifiedGoogle(user,token)) return reply(401);
      const profile = await profileState(db,user);
      if (!profile || (!exchange && profile.needsSetup)) return reply(401);
      // Do not transfer provider_token, provider_refresh_token or user metadata.
      keep = true;
      return asTokens(session);
    } finally {
      if (!keep) await db.auth.admin.signOut(token,"local");
    }
  } catch { return reply(503); }
}
