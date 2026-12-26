import { NextRequest, NextResponse } from "next/server";
import { candidateContext, GMAIL_SCOPE } from "../../../../../lib/candidateGmail";

const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
const disconnected = { connected: false, email: null, connectedAt: null, scopes: [] };

export async function GET(req: NextRequest) {
  try {
    const context = await candidateContext(req);
    if (!context) return NextResponse.json({ message: "Session requise." }, { status: 401, headers });
    const { data, error } = await context.supabase
      .from("CandidateGmailConnection")
      .select("googleEmail,connectedAt,scopes,encryptedAccessToken,encryptedRefreshToken,accessTokenExpiresAt")
      .eq("userId", context.user.id)
      .maybeSingle();
    if (error) throw new Error();
    // Report the stored grant, without exchanging a token or exposing its value.
    const usable = data?.encryptedAccessToken && (data.encryptedRefreshToken ||
      Date.parse(data.accessTokenExpiresAt) > Date.now() + 60_000);
    if (!usable || !data?.googleEmail || !data.connectedAt ||
        !Array.isArray(data.scopes) || !data.scopes.includes(GMAIL_SCOPE)) {
      return NextResponse.json(disconnected, { headers });
    }
    return NextResponse.json({
      connected: true, email: data.googleEmail, connectedAt: data.connectedAt, scopes: data.scopes,
    }, { headers });
  } catch {
    return NextResponse.json({ message: "Statut Gmail indisponible." }, { status: 500, headers });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const context = await candidateContext(req);
    if (!context) return NextResponse.json({ message: "Session requise." }, { status: 401, headers });
    const { error } = await context.supabase.from("CandidateGmailConnection").delete().eq("userId", context.user.id);
    if (error) throw new Error();
    return NextResponse.json(disconnected, { headers });
  } catch {
    return NextResponse.json({ message: "Déconnexion Gmail impossible." }, { status: 500, headers });
  }
}
