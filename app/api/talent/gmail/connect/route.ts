import { NextRequest, NextResponse } from "next/server";
import { candidateContext, googleAuthorizationUrl } from "../../../../../lib/candidateGmail";

async function start(request: NextRequest, format: "redirect" | "json") {
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
  try {
    const context = await candidateContext(request);
    if (!context) return NextResponse.json({ message: "Session requise." }, { status: 401, headers });
    const url = googleAuthorizationUrl(request, context.user.id);
    return format === "redirect" ? NextResponse.redirect(url, { headers }) : NextResponse.json({ url }, { headers });
  } catch {
    return NextResponse.json({ message: "Connexion Gmail indisponible." }, { status: 500, headers });
  }
}

// Android inspects the redirect. Web clients attach a session only to the Jobly
// request and navigate separately, without forwarding the bearer token.
export async function GET(request: NextRequest) { return start(request, "redirect"); }
export async function POST(request: NextRequest) { return start(request, "json"); }
