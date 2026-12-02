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
    const { data: provider, error: providerError } = await db.from("MobilityServiceProvider")
      .select("id,status,kycStatus")
      .eq("userId", user.id)
      .maybeSingle();
    if (providerError) throw new Error(providerError.message);
    if (!provider || provider.status !== "ACTIVE" || provider.kycStatus !== "VERIFIED") {
      return NextResponse.json({ message: "Prestataire Mobility vérifié et actif requis." }, { status: 403 });
    }
    const { data: current, error: currentError } = await db.from("MobilityProviderAssignment")
      .select("id,status,mobilityRequestId")
      .eq("id", assignmentId)
      .eq("providerId", provider.id)
      .maybeSingle();
    if (currentError) throw new Error(currentError.message);
    if (!current) return NextResponse.json({ message: "Affectation introuvable." }, { status: 404 });

    const allowed: Record<string, string[]> = {
      PROPOSED: ["ACCEPTED", "DECLINED"],
      ACCEPTED: ["IN_PROGRESS"],
      IN_PROGRESS: ["COMPLETED"],
      DECLINED: [],
      COMPLETED: [],
      CANCELLED: [],
    };
    if (!allowed[String(current.status)]?.includes(nextStatus)) {
      return NextResponse.json({ message: "Transition d'affectation non autorisée." }, { status: 409 });
    }
    const now = new Date().toISOString();
    const updates: Record<string, unknown> = { status: nextStatus, updatedAt: now };
    if (nextStatus === "ACCEPTED") updates.acceptedAt = now;
    if (nextStatus === "COMPLETED") updates.completedAt = now;
    const { data, error } = await db.from("MobilityProviderAssignment")
      .update(updates)
      .eq("id", assignmentId)
      .eq("providerId", provider.id)
      .select("id,status,acceptedAt,completedAt")
      .single();
    if (error) throw new Error(error.message);
    const { error: eventError } = await db.from("MobilityProcessEvent").insert({
      mobilityRequestId: current.mobilityRequestId,
      actorUserId: user.id,
      actorRole: "MOBILITY_PROVIDER",
      eventType: "PROVIDER_ASSIGNMENT_" + nextStatus,
      fromStatus: current.status,
      toStatus: nextStatus,
      title: "Mise à jour du service partenaire",
      description: "Le prestataire a mis à jour l'état de sa mission.",
      metadata: { assignmentId },
      visibleToTalent: true,
      visibleToRecruiter: true,
      visibleToInstitution: true,
    });
    if (eventError) {
      return NextResponse.json({ message: "L'état a changé, mais l'événement d'audit n'a pas pu être écrit: " + eventError.message, assignment: data }, { status: 500 });
    }
    return NextResponse.json({ assignment: data });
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
