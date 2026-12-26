import { NextRequest, NextResponse } from "next/server";
import { adminClient } from "../../../../../lib/server-auth";
import { GMAIL_SCOPE, publicUrl, encryptToken, exchangeCode, gmailProfile, verifyOAuthState } from "../../../../../lib/candidateGmail";

export async function GET(request: NextRequest) {
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");
  function result(outcome: "connected" | "error", reason?: string) {
    const destination = new URL("/jobs", publicUrl(request));
    destination.searchParams.set("gmail", outcome);
    if (reason) destination.searchParams.set("reason", reason);
    return NextResponse.redirect(destination, { headers });
  }
  if (error) return result("error", error === "access_denied" ? error : "oauth_failed");
  if (!code || !state) return NextResponse.json({ message: "Réponse OAuth Gmail incomplète." }, { status: 400, headers });

  try {
    const userId = verifyOAuthState(state);
    const tokens = await exchangeCode(code, request);
    const scopes = String(tokens.scope || "").split(/\s+/).filter(Boolean);
    if (!scopes.includes(GMAIL_SCOPE)) return result("error", "send_permission_required");
    const profile = await gmailProfile(tokens.access_token);
    const supabase = adminClient();
    const now = new Date();
    // Google can omit the refresh token on a subsequent authorization.
    // Preserve the existing one only for the same verified Google address.
    let encryptedRefreshToken = tokens.refresh_token ? encryptToken(tokens.refresh_token) : null;
    if (!encryptedRefreshToken) {
      const previous = await supabase.from("CandidateGmailConnection")
        .select("googleEmail,encryptedRefreshToken").eq("userId", userId).maybeSingle();
      if (previous.error) throw new Error("Connexion Gmail indisponible.");
      if (previous.data && previous.data.googleEmail?.toLowerCase() === profile.email.toLowerCase()) {
        encryptedRefreshToken = previous.data.encryptedRefreshToken || null;
      }
    }
    const { error: dbError } = await supabase.from("CandidateGmailConnection").upsert({
      userId,
      googleEmail: profile.email,
      encryptedAccessToken: encryptToken(tokens.access_token),
      encryptedRefreshToken,
      accessTokenExpiresAt: new Date(now.getTime() + Number(tokens.expires_in || 3600) * 1000).toISOString(),
      scopes,
      connectedAt: now.toISOString(),
      updatedAt: now.toISOString(),
    }, { onConflict: "userId" });
    if (dbError) throw new Error(dbError.message);
    return result("connected");
  } catch {
    return result("error", "oauth_failed");
  }
}
