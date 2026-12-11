import { NextRequest, NextResponse } from "next/server";
import { adminClient, ensureUser, getAuthUser } from "../../../../lib/server-auth";

type RouteContext = { params: Promise<{ id: string }> };

const CANDIDATE_FINAL_STATUSES = ["OFFER", "REJECTED"];

async function loadOwnedApplication(supabase: ReturnType<typeof adminClient>, userId: string, id: string) {
  const { data, error } = await supabase.from("Application").select("*").eq("id", id).eq("userId", userId).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

// PATCH — actions candidat uniquement :
//  - joindre/mettre à jour la preuve (Brouillon → En attente) ;
//  - déclarer un statut final (Acceptée/Refusée) ;
//  - renseigner une date d'entretien.
// Règle de conflit (spec 12.2) : si le recruteur a déjà fixé le statut final
// (statusSource = "RECRUITER"), la déclaration du candidat ne l'écrase jamais.
export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const authUser = await getAuthUser(req);
    if (!authUser) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const supabase = adminClient();
    const user = await ensureUser(supabase, authUser);

    const existing = await loadOwnedApplication(supabase, user.id, id);
    if (!existing) return NextResponse.json({ message: "Candidature introuvable." }, { status: 404 });

    const b = await req.json().catch(()=>null);
    if(!b||typeof b!=="object"||Array.isArray(b))return NextResponse.json({message:"Requête invalide."},{status:400});
    const actions=["proofUrl","interviewAt","status"].filter(k=>Object.prototype.hasOwnProperty.call(b,k));
    if(actions.length!==1||Object.keys(b).length!==1)return NextResponse.json({message:"Une seule action de suivi est requise."},{status:400});
    const conflict=()=>NextResponse.json({message:"Le statut a changé ou cette action est indisponible. Actualisez la candidature."},{status:409});
    if(existing.statusSource!=="CANDIDATE")return conflict();
    const payload: Record<string, unknown> = { updatedAt: new Date().toISOString() };

    if (typeof b.proofUrl === "string" && b.proofUrl.trim()) {
      if(b.proofUrl.length>2048)return NextResponse.json({message:"Lien de preuve invalide."},{status:400});
      let url:URL;try{url=new URL(b.proofUrl.trim());}catch{return NextResponse.json({message:"Lien de preuve invalide."},{status:400});}
      if(!["https:","http:"].includes(url.protocol)||url.username||url.password)return NextResponse.json({message:"Lien de preuve invalide."},{status:400});
      if(existing.status!=="DISCOVERED"||existing.statusSource==="RECRUITER")return conflict();
      payload.proofUrl = url.toString();
      // Joindre une preuve fait passer Brouillon → En attente, sauf si un statut
      // plus avancé a déjà été atteint (ne jamais faire régresser un statut).
      if (existing.status === "DISCOVERED") {
        payload.status = "SUBMITTED";
        payload.submittedAt = new Date().toISOString();
      }
    }

    if (typeof b.interviewAt === "string" && b.interviewAt) {
      if(!["SUBMITTED","ACKNOWLEDGED"].includes(existing.status)||existing.statusSource==="RECRUITER")return conflict();
      const instant=new Date(b.interviewAt);
      if(!Number.isFinite(instant.getTime())||instant.toISOString()!==b.interviewAt)return NextResponse.json({message:"Date d’entretien invalide."},{status:400});
      payload.interviewAt = instant.toISOString();
      if (existing.status === "SUBMITTED" || existing.status === "ACKNOWLEDGED") {
        payload.status = "INTERVIEW";
      }
    }

    if (typeof b.status === "string" && CANDIDATE_FINAL_STATUSES.includes(b.status)) {
      if(existing.statusSource==="RECRUITER"||!["SUBMITTED","ACKNOWLEDGED","INTERVIEW"].includes(existing.status))return conflict();
      payload.status=b.status;
      payload.statusSource="CANDIDATE";
    }
    if(Object.keys(payload).length===1)return NextResponse.json({message:"Action de suivi invalide."},{status:400});
    // Compare-and-set: do not overwrite a recruiter transition made after the read.
    let mutation=supabase.from("Application").update(payload).eq("id",id).eq("userId",user.id).eq("status",existing.status);
    mutation=existing.statusSource==null?mutation.is("statusSource",null):mutation.eq("statusSource",existing.statusSource);
    mutation=existing.updatedAt==null?mutation.is("updatedAt",null):mutation.eq("updatedAt",existing.updatedAt);
    const { data, error } = await mutation.select("*").maybeSingle();
    if (error) throw new Error(error.message);

    if(!data)return conflict();
    return NextResponse.json({ application: data });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Impossible de mettre à jour la candidature." },
      { status: 500 }
    );
  }
}
