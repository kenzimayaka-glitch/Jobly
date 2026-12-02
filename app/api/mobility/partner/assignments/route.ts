import { NextRequest, NextResponse } from "next/server";
import { adminClient, authUser, ensureUser } from "../../../../../lib/mobilityB4Server";

export async function GET(req: NextRequest) {
  try {
    const auth = await authUser(req);
    if (!auth) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const db = adminClient();
    const user = await ensureUser(db, auth);
    const { data: provider, error: providerError } = await db.from("MobilityServiceProvider")
      .select("id,status,kycStatus")
      .eq("userId", user.id)
      .maybeSingle();
    if (providerError) throw new Error(providerError.message);
    if (!provider || provider.status !== "ACTIVE" || provider.kycStatus !== "VERIFIED") {
      return NextResponse.json({ message: "Prestataire Mobility vérifié et actif requis." }, { status: 403 });
    }
    const { data, error } = await db.from("MobilityProviderAssignment")
      .select("id,mobilityRequestId,serviceId,status,agreedAmount,currency,notes,acceptedAt,completedAt,createdAt,MobilityProviderService(title,serviceType,city),MobilityRequest(departCity,arriveeCity,distanceKm,status,costTotal)")
      .eq("providerId", provider.id)
      .order("createdAt", { ascending: false });
    if (error) throw new Error(error.message);
    return NextResponse.json({ assignments: data || [] });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Demandes prestataire indisponibles." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await authUser(req);
    if (!auth) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const body = await req.json().catch(() => ({}));
    const assignmentId = String(body.assignmentId || "").trim();
    const nextStatus = String(body.status || "").toUpperCase();
    if (!assignmentId || !["ACCEPTED", "DECLINED", "IN_PROGRESS", "COMPLETED"].includes(nextStatus)) {
      return NextResponse.json({ message: "Affectation ou statut invalide." }, { status: 400 });
    }
    const db = adminClient();
    const user = await ensureUser(db, auth);
    const result = await db.rpc("mobility_transition_assignment", {p_assignment_id: assignmentId,p_actor_user_id: String(user.id),p_next_status: nextStatus});
    if (result.error) {
      const code = String(result.error.message);
      const status = code.includes("MOBILITY_PROVIDER_REQUIRED") ? 403 : code.includes("MOBILITY_ASSIGNMENT_NOT_FOUND") ? 404 : code.includes("MOBILITY_ASSIGNMENT_TRANSITION_DENIED") ? 409 : code.includes("MOBILITY_ASSIGNMENT_INVALID") || result.error.code === "22P02" ? 400 : 500;
      return NextResponse.json({message: status===403 ? "Prestataire Mobility vérifié et actif requis." : status===404 ? "Affectation introuvable." : status===409 ? "Transition d'affectation non autorisée." : status===400 ? "Affectation ou statut invalide." : "Mise à jour de l'affectation impossible."},{status});
    }
    return NextResponse.json({assignment: result.data});
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Mise à jour de l'affectation impossible." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await authUser(req);
    if (!auth) return NextResponse.json({message:"Session requise."},{status:401});
    const body=await req.json().catch(()=>({}));
    const assignmentId=String(body.assignmentId||"").trim(), passCode=String(body.passCode||"").trim();
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(assignmentId)||!/^JOBLY-MOB-[0-9a-f]{32}$/.test(passCode)) return NextResponse.json({message:"Affectation et code Pass requis."},{status:400});
    const db=adminClient(),user=await ensureUser(db,auth);
    const result=await db.rpc("mobility_consume_pass",{p_assignment_id:assignmentId,p_actor_user_id:String(user.id),p_code:passCode});
    if(result.error){const code=String(result.error.message);return NextResponse.json({message:"Usage du Pass refusé ou indisponible."},{status:code.includes("ASSIGNMENT_DENIED")?403:/MOBILITY_PASS_(INVALID|NOT_READY|EXHAUSTED)/.test(code)?409:503});}
    return NextResponse.json({usage:result.data},{headers:{"Cache-Control":"no-store"}});
  } catch { return NextResponse.json({message:"Usage du Pass indisponible."},{status:503}); }
}
