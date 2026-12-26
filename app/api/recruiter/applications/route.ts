import { NextRequest, NextResponse } from "next/server";
import { adminClient, ensureUser, getAuthUser } from "../../../../lib/server-auth";

// GET /api/recruiter/applications — espace Recruiter existant (spec 12.2).
//
// "Vu" est automatique : dès qu'un recruteur ouvre (liste ou détail) une
// candidature reçue sur l'une de ses offres RecruiterJob, on enregistre
// viewedAt et on fait passer le statut SUBMITTED → ACKNOWLEDGED. Aucune
// nouvelle brique : on réutilise l'espace Recruiter déjà construit.
//
// Note : ne couvre que les candidatures sur RecruiterJob. Les candidatures
// Discovery ("Job") n'ont pas de recruteur JOBLY à prévenir (offre externe).
export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const supabase = adminClient();
    const user = await ensureUser(supabase, authUser);
    // ?markViewed=0 : lecture « passive » (dashboard, compteurs, pitchs). Sans cela, ouvrir
    // le dashboard marquait toutes les candidatures « Vues » côté candidat sans qu’aucune
    // n’ait été réellement ouverte. Les écrans de traitement (ATS, Candidatures) gardent le
    // comportement spécifié (SUBMITTED → ACKNOWLEDGED).
    const markViewed = new URL(req.url).searchParams.get("markViewed") !== "0";

    const { data: ownJobs, error: jobsError } = await supabase
      .from("RecruiterJob")
      .select("id,title")
      .eq("recruiterUserId", user.id);
    if (jobsError) throw new Error(jobsError.message);

    const ownJobIds = (ownJobs || []).map((j: any) => j.id);
    if (!ownJobIds.length) return NextResponse.json({ applications: [] });

    const { data: apps, error: appsError } = await supabase
      .from("Application")
      .select("*")
      .in("recruiterJobId", ownJobIds)
      // A prepared letter belongs to the candidate until the application is sent.
      .in("status", ["SUBMITTED","ACKNOWLEDGED","INTERVIEW","OFFER","REJECTED","WITHDRAWN"])
      .order("updatedAt", { ascending: false });
    if (appsError) throw new Error(appsError.message);

    let applications = apps || [];
    const userIds = Array.from(new Set(applications.map((a: any) => a.userId).filter(Boolean)));
    const usersById = new Map<string, any>();
    if (userIds.length) {
      const { data: users, error: usersError } = await supabase
        .from("User")
        .select("id,firstName,lastName,displayName,email,profilePhotoUrl,pitchVideoUrl,pitchVideoDurationMs")
        .in("id", userIds);
      if (usersError) throw new Error(usersError.message);
      for (const u of users || []) usersById.set(u.id, u);
    }

    // Marquer "Vu" les candidatures pas encore ouvertes (SUBMITTED → ACKNOWLEDGED).
    const toMark = markViewed ? applications.filter((a: any) => !a.viewedAt && a.status === "SUBMITTED") : [];
    if (toMark.length) {
      const now = new Date().toISOString();
      const ids = toMark.map((a: any) => a.id);
      // A decision made after the first read must never be overwritten by a view.
      const { data: changed, error: updateError } = await supabase
        .from("Application")
        .update({ viewedAt: now, status: "ACKNOWLEDGED", updatedAt: now })
        .in("id", ids).in("recruiterJobId", ownJobIds)
        .eq("status", "SUBMITTED").is("viewedAt", null).select("*");
      if (updateError) throw new Error(updateError.message);
      const latest = new Map<string, any>((changed || []).map((a: any) => [a.id, a] as const));
      const lost = ids.filter((id: string) => !latest.has(id));
      if (lost.length) {
        const { data: fresh, error: readError } = await supabase.from("Application")
          .select("*").in("id", lost).in("recruiterJobId", ownJobIds);
        if (readError) throw new Error(readError.message);
        for (const row of fresh || []) latest.set(row.id, row);
      }
      const attempted = new Set(ids);
      applications = applications.flatMap((before: any) => {
        if (!attempted.has(before.id)) return [before];
        const after = latest.get(before.id);
        return after && after.userId === before.userId && after.recruiterJobId === before.recruiterJobId
          ? [after] : [];
      });
    }

    // Resolve availability without returning a signed URL, document or storage path.
    // This optional lookup must not hide existing applications on an older database.
    const direct = new Map<string,string>();
    const enabled = process.env.VERCEL_ENV === "production"
      ? process.env.JOBLY_NATIVE_OFFERS_ENABLED === "true" && process.env.NEXT_PUBLIC_SUPABASE_URL === "https://mpoyaegtwtmhookdzqdy.supabase.co"
      : process.env.JOBLY_ANDROID_OFFER_QA === "enabled" && process.env.NEXT_PUBLIC_SUPABASE_URL === "https://ofqqrryamslxoqkklraw.supabase.co";
    if (enabled && user.role === "RECRUITER") {
      const ids = applications.filter((item:any) => item.sourceType === "JOBLY" && item.submittedAt).map((item:any) => item.id);
      for (let i = 0; i < ids.length; i += 80) {
        try {
          const {data: receipts, error: unreadable} = await supabase.from("jobly_direct_receipts")
            .select("application,candidate_account")
            .eq("recruiter",user.id).in("application",ids.slice(i,i+80));
          if (!unreadable) for (const row of receipts || []) direct.set(row.application,row.candidate_account);
        } catch { /* the list is still accessible without an attachment */ }
      }
    }
    const jobsById = new Map((ownJobs || []).map((j: any) => [j.id, j]));
    const results = applications.map((a: any) => ({
      id: a.id,
      userId: a.userId,
      recruiterJobId: a.recruiterJobId,
      jobTitle: jobsById.get(a.recruiterJobId)?.title ?? null,
      status: a.status,
      statusSource: a.statusSource,
      submittedAt: a.submittedAt || null,
      sourceType: a.sourceType || null,
      directCvAvailable: !!a.userId && direct.get(a.id) === a.userId,
      proofUrl: a.proofUrl,
      viewedAt: a.viewedAt,
      interviewAt: a.interviewAt,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
      candidateName: usersById.get(a.userId)?.displayName
        || [usersById.get(a.userId)?.firstName, usersById.get(a.userId)?.lastName].filter(Boolean).join(" ")
        || "Candidat",
      candidateEmail: usersById.get(a.userId)?.email || "",
      profilePhotoUrl: usersById.get(a.userId)?.profilePhotoUrl || null,
      pitchVideoUrl: usersById.get(a.userId)?.pitchVideoUrl || null,
      pitchVideoDurationMs: usersById.get(a.userId)?.pitchVideoDurationMs || null,
      cvUrl: a.cvUrl || null,
      cvPhotoUrl: a.cvPhotoUrl || null,
      letterText: a.letterText || "",
      atsScore: typeof a.atsScore === "number" ? a.atsScore : null,
    }));

    return NextResponse.json({ applications: results },{headers:{"Cache-Control":"private, no-store"}});
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Impossible de charger les candidatures reçues." },
      { status: 500 }
    );
  }
}
