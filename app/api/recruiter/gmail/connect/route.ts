import { NextRequest, NextResponse } from "next/server";
import { saveGmailTokens, RecruiterGmailAccessError } from "../../../../../lib/gmailServer";

const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const accessToken = typeof body?.accessToken === "string" ? body.accessToken : null;
    const refreshToken = typeof body?.refreshToken === "string" ? body.refreshToken : null;
    if (!accessToken) return NextResponse.json({ message: "Jeton Google manquant." }, { status: 400, headers });
    const result = await saveGmailTokens(req, { accessToken, refreshToken });
    return NextResponse.json(result, { headers });
  } catch (error) {
    if (error instanceof RecruiterGmailAccessError) {
      return NextResponse.json({ message: error.message }, { status: error.status, headers });
    }
    return NextResponse.json({ message: "Connexion Gmail impossible." }, { status: 500, headers });
  }
}
