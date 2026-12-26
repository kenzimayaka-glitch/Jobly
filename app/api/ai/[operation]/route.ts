import { NextRequest, NextResponse } from "next/server";
import { runAiGateway } from "../../../../lib/aiGateway";

const headers = { "Cache-Control": "private, no-store" };

export async function POST(req: NextRequest, { params }: { params: Promise<{ operation: string }> }) {
  try {
    const body = await req.json().catch(() => ({}));
    const result = await runAiGateway(req, (await params).operation, body);
    return NextResponse.json(result, { status: result.ok ? 200 : result.status, headers });
  } catch {
    return NextResponse.json({ ok: false, message: "Service IA indisponible." }, { status: 500, headers });
  }
}
