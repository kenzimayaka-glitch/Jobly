import { NextRequest, NextResponse } from "next/server";
import { adminClient, cleanStrings, ensureUser, getAuthUser, newId } from "../../../../lib/server-auth";
import { enforceRecruiterMarketEntitlement, normalizeRecruiterMarket } from "../../../../lib/recruiterMarket";

async function authorizeRecruiterWorkspace(supabase: ReturnType<typeof adminClient>, user: { id: string; role?: string }, authUserId: string) {
  if (user.role === "RECRUITER" || user.role === "ADMIN") return true;
  const { data, error } = await supabase.from("RecruiterProfile").select("id").eq("userId", authUserId).maybeSingle();
  if (error) throw new Error(error.message);
  if (data) return true;
  const { data: ownedJob, error: jobsError } = await supabase.from("RecruiterJob").select("id").eq("recruiterUserId", user.id).limit(1).maybeSingle();
  if (jobsError) throw new Error(jobsError.message);
  return Boolean(ownedJob);
}

// NOTE (C0.9.7): cette route interrogeait auparavant une table "recruiter_jobs"
// qui n'existe dans aucune migration ni script SQL du projet, avec le client
// Supabase scoped-session (clé anon + Authorization) et "recruiter_id" = uid
// Supabase brut. Ni la table ni la clé de propriété n'étaient cohérentes avec
// le reste de l'app (Profile/Experience/Skill utilisent tous l'id interne
// "User", pas l'uid Supabase). Réécrite pour suivre exactement le pattern de
// /api/profile : client admin (service role) + "User".id comme clé de
// propriété, sur la vraie table "RecruiterJob" (voir
// supabase/RECRUITER-PARTNER-FOUNDATION.sql).

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) {
      return NextResponse.json({ message: "Session requise." }, { status: 401 });
    }
    const supabase = adminClient();
    const user = await ensureUser(supabase, authUser);
    if (!await authorizeRecruiterWorkspace(supabase, user, authUser.id)) {
      return NextResponse.json({ message: "Espace recruteur requis." }, { status: 403 });
    }

    const { data, error } = await supabase
      .from("RecruiterJob")
      .select("*")
      .eq("recruiterUserId", user.id)
      .order("createdAt", { ascending: false });

    if (error) {
      return NextResponse.json({ message: error.message }, { status: 500 });
    }

    const offerEnabled=process.env.VERCEL_ENV==="production"
      ? process.env.JOBLY_NATIVE_OFFERS_ENABLED==="true" &&
        process.env.NEXT_PUBLIC_SUPABASE_URL==="https://mpoyaegtwtmhookdzqdy.supabase.co"
      : process.env.JOBLY_ANDROID_OFFER_QA==="enabled" &&
        process.env.NEXT_PUBLIC_SUPABASE_URL==="https://ofqqrryamslxoqkklraw.supabase.co";
    if (offerEnabled &&
        req.headers.get("x-jobly-android-metrics")==="1") {
      const result=await supabase.rpc("jobly_view_counts",{owner_id:user.id});
      const counts=new Map<string,number>();
      if (!result.error) for(const item of result.data ?? []) {
        if(Number.isSafeInteger(item.views) && item.views>=0) counts.set(item.offer_id,item.views);
      }
      return NextResponse.json({jobs:(data??[]).map(job=>({...job,views:counts.get(job.id)??null}))},{headers:{"Cache-Control":"private, no-store"}});
    }
    return NextResponse.json({ jobs: data || [] });
  } catch (e) {
    return NextResponse.json(
      { message: e instanceof Error ? e.message : "Erreur." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) {
      return NextResponse.json({ message: "Session requise." }, { status: 401 });
    }
    const supabase = adminClient();
    const user = await ensureUser(supabase, authUser);
    if (!await authorizeRecruiterWorkspace(supabase, user, authUser.id)) {
      return NextResponse.json({ message: "Espace recruteur requis." }, { status: 403 });
    }

    const b = await req.json();
    const cvOnly = b.joblyCvOnly === true;
    if (b.joblyCvOnly !== undefined && typeof b.joblyCvOnly !== "boolean")
      return NextResponse.json({ message: "Choix de candidature invalide." }, {status:400});
    if (cvOnly) {
      const enabled = process.env.VERCEL_ENV === "production"
        ? process.env.JOBLY_NATIVE_OFFERS_ENABLED === "true" && process.env.NEXT_PUBLIC_SUPABASE_URL === "https://mpoyaegtwtmhookdzqdy.supabase.co"
        : process.env.JOBLY_ANDROID_OFFER_QA === "enabled" && process.env.NEXT_PUBLIC_SUPABASE_URL === "https://ofqqrryamslxoqkklraw.supabase.co";
      if (!enabled) return NextResponse.json({message:"Candidature directe indisponible."},{status:503});
      if (user.role !== "RECRUITER") return NextResponse.json({message:"Compte recruteur requis."},{status:403});
      if (b.applicationProfile !== undefined || b.applicationUrl || b.applyUrl || b.applicationReady !== undefined || b.channel)
        return NextResponse.json({message:"Modalités de candidature incompatibles."},{status:400});
    }
    const title = String(b.title || "").trim();
    const description = String(b.description || "").trim();

    if (!title || !description) {
      return NextResponse.json(
        { message: "Le titre et la description sont obligatoires." },
        { status: 400 }
      );
    }

    let company = String(b.companyName || "").trim();
    if (!company) {
      const p = await supabase
        .from("RecruiterProfile")
        .select("companyName")
        .eq("userId", user.id)
        .maybeSingle();
      company = p.data?.companyName || "Mon entreprise";
    }

    const now = new Date().toISOString();
    const market = normalizeRecruiterMarket(b, user.country);
    const entitlement = await enforceRecruiterMarketEntitlement(supabase, user.id, market, b.status === "published" ? "published" : "draft");
    if (!entitlement.ok) return NextResponse.json({ message: entitlement.message }, { status: 403 });
    const payload = {
      id: newId(),
      recruiterUserId: user.id,
      title,
      companyName: company,
      location: String(b.location || "").trim() || null,
      countryCode: market.countryCode,
      distributionScope: market.distributionScope,
      targetCountryCodes: market.targetCountryCodes,
      mode: b.mode || "Hybride",
      contract: b.contract || "CDI",
      salary: String(b.salary || "").trim() || null,
      sector: String(b.sector || "").trim() || null,
      description,
      tags: cleanStrings(b.tags),
      ...(cvOnly ? {applicationReady: true, applicationProfile: {channel:"JOBLY", adapterKey:"JOBLY_ATS_CV_ONLY"}} : {}),
      status: b.status === "published" ? "published" : "draft",
      updatedAt: now,
    };

    const { data, error } = await supabase
      .from("RecruiterJob")
      .insert(payload)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ message: error.message }, { status: 500 });
    }

    return NextResponse.json({ job: data }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { message: e instanceof Error ? e.message : "Erreur." },
      { status: 500 }
    );
  }
}
