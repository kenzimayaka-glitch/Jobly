import { NextRequest, NextResponse } from "next/server";
import { adminClient, ensureUser, getAuthUser } from "../../../../lib/server-auth";

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthUser(req);
    if (!auth) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const sb = adminClient();
    const user = await ensureUser(sb, auth);
    const { data, error } = await sb.from("Profile").select("publicDiscoverable").eq("userId", user.id).maybeSingle();
    if (error) throw new Error("Visibilité indisponible.");
    if (!data || typeof data.publicDiscoverable !== "boolean") return NextResponse.json({ message: "Profil indisponible." }, { status: 404 });
    return NextResponse.json({ publicDiscoverable: data.publicDiscoverable });
  } catch {
    return NextResponse.json({ message: "Impossible de lire la visibilité." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthUser(req);
    if (!auth) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const body = await req.json().catch(() => null);
    if (typeof body?.publicDiscoverable !== "boolean") return NextResponse.json({ message: "Visibilité invalide." }, { status: 400 });
    const sb = adminClient();
    const user = await ensureUser(sb, auth);
    const { data, error } = await sb.from("Profile").update({ publicDiscoverable: body.publicDiscoverable }).eq("userId", user.id).select("publicDiscoverable").maybeSingle();
    if (error) throw new Error("Enregistrement impossible.");
    if (!data) return NextResponse.json({ message: "Profil indisponible." }, { status: 404 });
    if (data.publicDiscoverable !== body.publicDiscoverable) return NextResponse.json({ message: "Visibilité non confirmée." }, { status: 409 });
    return NextResponse.json({ ok: true, publicDiscoverable: data.publicDiscoverable });
  } catch {
    return NextResponse.json({ message: "Impossible de modifier la visibilité." }, { status: 500 });
  }
}
