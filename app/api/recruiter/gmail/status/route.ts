import { NextRequest, NextResponse } from "next/server";
import { recruiterContext, hasRecruiterGmailScopes } from "../../../../../lib/gmailServer";

const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
const disconnected = { connected: false, email: null, connectedAt: null };

export async function GET(req: NextRequest) {
  try {
    const context = await recruiterContext(req);
    if (!context) return NextResponse.json({ message: "Session requise." }, { status: 401, headers });
    const { data, error } = await context.supabase
      .from("RecruiterGmailConnection")
      .select("googleEmail,connectedAt,scopes,encryptedAccessToken,encryptedRefreshToken,accessTokenExpiresAt")
      .eq("recruiterUserId", context.user.id)
      .maybeSingle();
    if (error) throw new Error();
    // Report the stored grant, without exchanging a token or exposing its value.
    const usable = data?.encryptedAccessToken && (data.encryptedRefreshToken ||
      Date.parse(data.accessTokenExpiresAt) > Date.now() + 60_000);
    if (!usable || !data?.googleEmail || !data.connectedAt ||
        !hasRecruiterGmailScopes(data.scopes) ||
        data.googleEmail.toLowerCase() !== context.authUser.email?.toLowerCase()) {
      return NextResponse.json(disconnected, { headers });
    }
    return NextResponse.json({
      connected: true, email: data.googleEmail, connectedAt: data.connectedAt,
    }, { headers });
  } catch {
    return NextResponse.json({ message: "Statut Gmail indisponible." }, { status: 500, headers });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const context = await recruiterContext(req);
    if (!context) return NextResponse.json({ message: "Session requise." }, { status: 401, headers });
    const { error } = await context.supabase.from("RecruiterGmailConnection").delete().eq("recruiterUserId", context.user.id);
    if (error) throw new Error();
    return NextResponse.json(disconnected, { headers });
  } catch {
    return NextResponse.json({ message: "Déconnexion Gmail impossible." }, { status: 500, headers });
  }
}
