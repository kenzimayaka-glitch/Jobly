import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getOrCreateJourney, generateJourneyRecommendations } from "@/lib/careerJourney";
import { getCareerJourneyEntitlements } from "@/lib/careerJourneyEntitlements";
import { enforceCareerReviewLimit } from "@/lib/careerReviewLimit";

export async function GET(request: NextRequest) {
  try {
    const ctx = await getOrCreateJourney(request);
    const [evidenceResult, portfolioResult] = await Promise.all([
      ctx.supabase.from("CareerEvidence").select("*").eq("userId", ctx.user.id).order("createdAt", { ascending: false }).limit(50),
      ctx.supabase.from("CareerPortfolioItem").select("*").eq("userId", ctx.user.id).order("createdAt", { ascending: false }).limit(20),
    ]);
    if (evidenceResult.error) throw new Error(`Impossible de charger les preuves Career Journey : ${evidenceResult.error.message}`);
    if (portfolioResult.error) throw new Error(`Impossible de charger le portfolio Career Journey : ${portfolioResult.error.message}`);
    return NextResponse.json({
      ok: true,
      journey: ctx.journey,
      goals: ctx.goals,
      missions: ctx.missions,
      recommendations: ctx.recommendations,
      scenarios: ctx.scenarios,
      reviews: ctx.reviews,
      evidence: evidenceResult.data ?? [],
      portfolio: portfolioResult.data ?? [],
      entitlements: await getCareerJourneyEntitlements(ctx.supabase, ctx.user.id),
      profileContext: {
        targetRoles: ctx.context.profile?.targetRoles ?? [],
        preferredSectors: ctx.context.profile?.preferredSectors ?? [],
        targetCities: ctx.context.profile?.targetCities ?? [],
        remotePreference: ctx.context.profile?.remotePreference ?? "INDIFFERENT",
      },
    });
  } catch (error: any) {
    return NextResponse.json({ message: error?.message ?? "Impossible de charger Career Journey." }, { status: error?.status ?? 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const ctx = await getOrCreateJourney(request);
    if(body?.action==="EDIT_GOAL"){
      if(Object.keys(body).some(k=>!["action","goalId","expectedUpdatedAt","title","description","horizonMonths"].includes(k))
         || typeof body.goalId!=="string" || !/^[A-Za-z0-9_-]{1,160}$/.test(body.goalId)
         || typeof body.title!=="string" || !body.title.trim() || body.title.length>160
         || typeof body.description!=="string" || body.description.length>2000
         || typeof body.expectedUpdatedAt!=="string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)?$/.test(body.expectedUpdatedAt)
         || (body.horizonMonths!==null && (!Number.isInteger(body.horizonMonths)||body.horizonMonths<1||body.horizonMonths>60)))
        return NextResponse.json({message:"Objectif invalide."},{status:400});
      const previous=Date.parse(body.expectedUpdatedAt.endsWith("Z")||/[+-]\d\d:\d\d$/.test(body.expectedUpdatedAt)?body.expectedUpdatedAt:body.expectedUpdatedAt+"Z");
      if(!Number.isFinite(previous))return NextResponse.json({message:"Version invalide."},{status:400});
      const patch={title:body.title.trim(),description:body.description.trim()||null,horizonMonths:body.horizonMonths,
                   updatedAt:new Date(Math.max(Date.now(),previous+1)).toISOString()};
      const {data,error}=await ctx.supabase.from("CareerGoal").update(patch).eq("userId",ctx.user.id)
        .eq("journeyId",ctx.journey.id).eq("id",body.goalId).eq("updatedAt",body.expectedUpdatedAt)
        .select("*").maybeSingle();
      if(error)return NextResponse.json({message:"Modification indisponible."},{status:503});
      if(!data)return NextResponse.json({message:"Objectif modifié ou indisponible. Actualisez le parcours."},{status:409});
      return NextResponse.json({ok:true,goal:data});
    }
    if(body.action==="ADD_EVIDENCE"&&body.requestId!==undefined&&["targetRole","targetDescription","targetHorizonMonths","consentFollowUp","reviewFrequency","status"].some(k=>body[k]!==undefined))return NextResponse.json({message:"Action de preuve isolée requise."},{status:400});
    // Explicit native preference action: no mixed patches and no stale consent/frequency overwrite.
    if(body.action==="REVIEW_FREQUENCY"){
      const allowed=["OFF","WEEKLY","MONTHLY"];
      if(Object.keys(body).some(k=>!["action","reviewFrequency","expectedFrequency"].includes(k))||!allowed.includes(body.reviewFrequency)||!allowed.includes(body.expectedFrequency)||body.reviewFrequency===body.expectedFrequency)return NextResponse.json({message:"Fréquence invalide."},{status:400});
      const rights=await getCareerJourneyEntitlements(ctx.supabase,ctx.user.id);
      if(!rights.canPeriodicReview)return NextResponse.json({message:"La revue périodique est disponible à partir de Start.",requiredPlan:"START"},{status:403});
      if(ctx.journey.consentFollowUp!==true||ctx.journey.reviewFrequency!==body.expectedFrequency)return NextResponse.json({message:"Les préférences ont changé. Actualisez le parcours."},{status:409});
      const {data,error}=await ctx.supabase.from("CareerJourney").update({reviewFrequency:body.reviewFrequency,updatedAt:new Date().toISOString()}).eq("id",ctx.journey.id).eq("userId",ctx.user.id).eq("consentFollowUp",true).eq("reviewFrequency",body.expectedFrequency).select("*").maybeSingle();
      if(error)throw Error(error.message);
      if(!data)return NextResponse.json({message:"Les préférences ont changé. Actualisez le parcours."},{status:409});
      return NextResponse.json({ok:true,journey:data});
    }
    if(body.action==="CREATE_REVIEW"&&body.expectedFrequency!==undefined){
      if(Object.keys(body).some(k=>!["action","expectedFrequency"].includes(k))||!["WEEKLY","MONTHLY"].includes(body.expectedFrequency))return NextResponse.json({message:"Revue invalide."},{status:400});
      if(ctx.journey.consentFollowUp!==true||ctx.journey.reviewFrequency!==body.expectedFrequency)return NextResponse.json({message:"Les préférences ont changé. Actualisez le parcours."},{status:409});
    }
    const journeyPatch: Record<string, unknown> = {};
    for (const key of ["targetRole","targetDescription","targetHorizonMonths","consentFollowUp","reviewFrequency","status"]) {
      if (body[key] !== undefined) journeyPatch[key] = body[key];
    }
    if (journeyPatch.targetHorizonMonths !== undefined) {
      journeyPatch.targetHorizonMonths = Math.max(1, Math.min(60, Number(journeyPatch.targetHorizonMonths)));
    }
    if (journeyPatch.consentFollowUp !== undefined) journeyPatch.consentFollowUp = Boolean(journeyPatch.consentFollowUp);
    if (Object.keys(journeyPatch).length) {
      const { data, error } = await ctx.supabase.from("CareerJourney").update({ ...journeyPatch, updatedAt: new Date().toISOString() }).eq("id", ctx.journey.id).eq("userId", ctx.user.id).select("*").single();
      if (error) throw new Error(error.message);
      ctx.journey = data;
    }

    if (body.action === "CREATE_REVIEW") {
      const entitlements = await getCareerJourneyEntitlements(ctx.supabase, ctx.user.id);
      if (!entitlements.canPeriodicReview) return NextResponse.json({ message: "La revue périodique est disponible à partir de Start.", requiredPlan: "START" }, { status: 403 });
      if (ctx.journey.consentFollowUp !== true || !["WEEKLY","MONTHLY"].includes(ctx.journey.reviewFrequency)) return NextResponse.json({ message: "La revue périodique nécessite le consentement de suivi et une fréquence active." }, { status: 400 });
      const rateLimited = await enforceCareerReviewLimit(request, ctx.supabase, ctx.user.id);
      if (rateLimited) return rateLimited;
      const end = new Date();
      const start = new Date(end);
      start.setDate(end.getDate() - (ctx.journey.reviewFrequency === "WEEKLY" ? 7 : 30));
      const completed = ctx.missions.filter((m: any) => {
        if (m.status !== "COMPLETED") return false;
        const timestamp = m.completedAt ?? m.updatedAt;
        if (!timestamp) return false;
        const finished = new Date(timestamp);
        return finished >= start && finished <= end;
      }).length;
      const pending = ctx.missions.filter((m: any) => ["PROPOSED","ACCEPTED","IN_PROGRESS","DEFERRED"].includes(m.status)).length;
      const { data, error } = await ctx.supabase.from("CareerReview").insert({
        id: crypto.randomUUID(), userId: ctx.user.id, journeyId: ctx.journey.id,
        frequency: ctx.journey.reviewFrequency, periodStart: start.toISOString(), periodEnd: end.toISOString(),
        summary: `Revue ${ctx.journey.reviewFrequency === "WEEKLY" ? "hebdomadaire" : "mensuelle"} : ${completed} mission(s) terminée(s), ${pending} en attente.`,
        completedMissions: completed, pendingMissions: pending,
        readinessBefore: ctx.journey.latestReadiness, readinessAfter: ctx.journey.latestReadiness,
        nextPriorities: ctx.journey.latestSnapshot?.gaps ?? [],
      }).select("*").single();
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, review: data });
    }

    if (body.action === "REASSESS" || body.action === "RECOMMEND") {
      const result = await generateJourneyRecommendations(ctx);
      return NextResponse.json({ ok: true, journey: ctx.journey, assessment: result.assessment, recommendations: result.created });
    }

    if (body.action === "CREATE_GOAL") {
      const title = typeof body.title === "string" ? body.title.trim() : "";
      if (!title) return NextResponse.json({ message: "Le titre de l'objectif est requis." }, { status: 400 });
      const { data, error } = await ctx.supabase.from("CareerGoal").insert({
        id: crypto.randomUUID(), userId: ctx.user.id, journeyId: ctx.journey.id, title,
        description: typeof body.description === "string" ? body.description.trim() : null,
        horizonMonths: body.horizonMonths == null ? null : Math.max(1, Math.min(60, Number(body.horizonMonths))),
        priority: Number.isFinite(Number(body.priority)) ? Number(body.priority) : 0,
        constraints: body.constraints ?? null, successSignals: body.successSignals ?? null,
      }).select("*").single();
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, goal: data }, { status: 201 });
    }

    if (body.action === "CREATE_MISSION") {
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const objective = typeof body.objective === "string" ? body.objective.trim() : "";
      if (!title || !objective) return NextResponse.json({ message: "Le titre et l'objectif de la mission sont requis." }, { status: 400 });
      const entitlements = await getCareerJourneyEntitlements(ctx.supabase, ctx.user.id);
      const activeCount = ctx.missions.filter((m: any) => ["PROPOSED","ACCEPTED","IN_PROGRESS","DEFERRED"].includes(m.status)).length;
      if (activeCount >= entitlements.maxActiveMissions) return NextResponse.json({ message: "Quota de missions actives atteint.", requiredPlan: entitlements.plan === "FREE" ? "START" : "PREMIUM" }, { status: 403 });
      const performance = body.performance && typeof body.performance === "object" ? body.performance : null;
      const steps = Array.isArray(body.steps) ? body.steps.slice(0, 10) : [];
      const expectedEvidence = Array.isArray(body.expectedEvidence) ? body.expectedEvidence.slice(0, 10) : [];
      const { data, error } = await ctx.supabase.from("CareerMission").insert({
        id: crypto.randomUUID(), userId: ctx.user.id, journeyId: ctx.journey.id,
        goalId: body.goalId ?? null, recommendationId: body.recommendationId ?? null,
        title, objective, description: typeof body.description === "string" ? body.description.trim() : objective,
        gapTarget: typeof body.gapTarget === "string" ? body.gapTarget.trim() : null,
        steps: performance ? { performance, steps } : steps,
        expectedResult: typeof body.expectedResult === "string" ? body.expectedResult.trim() : null,
        expectedEvidence: JSON.stringify(expectedEvidence.length ? expectedEvidence : ["Un résultat réel", "Une preuve de terrain", "Un élément quantifiable"]),
        dueAt: body.dueAt ?? null, followUpAt: body.followUpAt ?? null,
      }).select("*").single();
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, mission: data }, { status: 201 });
    }

    if (body.action === "UPDATE_MISSION") {
      const { updateMission } = await import("@/lib/careerJourney");
      const missionId = typeof body.missionId === "string" ? body.missionId : "";
      if (!missionId) return NextResponse.json({ message: "missionId requis." }, { status: 400 });
      const result = await updateMission(ctx.supabase, ctx.user.id, missionId, body.missionAction, {
        progress: body.progress, note: body.note, response: body.response, dueAt: body.dueAt, followUpAt: body.followUpAt, expectedStatus: body.expectedStatus,
      });
      return NextResponse.json({ ok: true, mission: result });
    }

    if (body.action === "ADD_EVIDENCE") {
      // A native textual declaration has a stable request ID. Never mark it verified or attach arbitrary storage URLs.
      if (body.requestId !== undefined) {
        const reject = (message:string,status=400)=>NextResponse.json({message},{status});
        const keys = ["action","requestId","missionId","title","description","metric","value","unit","acceptedByUser"];
        const validText=(v:unknown,max:number,required=false)=>typeof v==="string"&&v.length<=max&&(!required||v.trim().length>0)&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/.test(v);
        if(Object.keys(body).some(k=>!keys.includes(k))||typeof body.requestId!=="string"||! /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.requestId)||typeof body.missionId!=="string"||!ctx.missions.some((m:any)=>m.id===body.missionId)||body.acceptedByUser!==true||!validText(body.title,240,true)||!validText(body.description,2000)||!validText(body.metric,200)||!validText(body.unit,30)||!(body.value===null||typeof body.value==="number"&&Number.isFinite(body.value)&&Math.abs(body.value)<=1e12)||((body.value!==null||body.unit.trim())&&!body.metric.trim()))return reject("Déclaration de terrain invalide.");
        const metadata={terrainKind:"NOTE",metric:body.metric.trim()||null,value:body.value,unit:body.unit.trim()||null};
        const row={id:body.requestId,userId:ctx.user.id,missionId:body.missionId,type:"DECLARATION",provenance:"DECLARED",title:body.title.trim(),description:body.description.trim()||null,verified:false,acceptedByUser:true,metadata};
        const lookup=()=>ctx.supabase.from("CareerEvidence").select("*").eq("id",row.id).eq("userId",ctx.user.id).maybeSingle();
        const same=(existing:any)=>existing&&existing.missionId===row.missionId&&existing.title===row.title&&(existing.description??null)===row.description&&existing.type===row.type&&existing.acceptedByUser===true&&existing.metadata?.terrainKind==="NOTE"&&(existing.metadata?.metric??null)===metadata.metric&&(existing.metadata?.value??null)===metadata.value&&(existing.metadata?.unit??null)===metadata.unit;
        const prior=await lookup();if(prior.error)throw Error(prior.error.message);
        if(prior.data)return same(prior.data)?NextResponse.json({ok:true,evidence:prior.data,replayed:true}):reject("Identifiant de demande déjà utilisé.",409);
        const saved=await ctx.supabase.from("CareerEvidence").insert(row).select("*").single();
        if(saved.error?.code==="23505"){
          const replay=await lookup();if(replay.error)throw Error(replay.error.message);
          return same(replay.data)?NextResponse.json({ok:true,evidence:replay.data,replayed:true}):reject("Identifiant de demande déjà utilisé.",409);
        }
        if(saved.error||!saved.data)throw Error(saved.error?.message??"Déclaration non confirmée.");
        return NextResponse.json({ok:true,evidence:saved.data},{status:201});
      }
      const missionId = typeof body.missionId === "string" ? body.missionId : null;
      const title = typeof body.title === "string" ? body.title.trim() : "";
      if (!title) return NextResponse.json({ message: "Le titre de la preuve est requis." }, { status: 400 });
      if (missionId) {
        const owned = ctx.missions.find((m: any) => m.id === missionId);
        if (!owned) return NextResponse.json({ message: "Mission introuvable." }, { status: 404 });
      }
      const allowed = new Set(["DECLARATION","DOCUMENT","PORTFOLIO","PROJECT","EXPERIENCE","ASSESSMENT","FEEDBACK"]);
      const type = allowed.has(body.type) ? body.type : "DECLARATION";
      const metadata = {
        terrainKind: typeof body.terrainKind === "string" ? body.terrainKind.slice(0, 40) : "NOTE",
        metric: typeof body.metric === "string" ? body.metric.trim().slice(0, 200) : null,
        value: typeof body.value === "number" ? body.value : null,
        unit: typeof body.unit === "string" ? body.unit.slice(0, 30) : null,
        occurredAt: body.occurredAt ?? null,
        source: typeof body.source === "string" ? body.source.trim().slice(0, 500) : null,
      };
      // Authenticated ownership does not confer evidence-verifier or storage-authority privileges.
      if (body.verified === true || (body.provenance != null && body.provenance !== "DECLARED") || (body.storageUrl != null && body.storageUrl !== "")) {
        return NextResponse.json({ message: "Une preuve déclarée ne peut pas être auto-vérifiée ni référencer un fichier non autorisé." }, { status: 400 });
      }
      const { data, error } = await ctx.supabase.from("CareerEvidence").insert({
        id: crypto.randomUUID(), userId: ctx.user.id, missionId,
        type, provenance: "DECLARED",
        title, description: typeof body.description === "string" ? body.description.trim() : null,
        sourceUrl: typeof body.sourceUrl === "string" ? body.sourceUrl.trim() : null,
        storageUrl: null,
        verified: false, acceptedByUser: body.acceptedByUser !== false, metadata,
      }).select("*").single();
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, evidence: data }, { status: 201 });
    }

    if (body.action === "CREATE_PORTFOLIO_ITEM") {
      const entitlements = await getCareerJourneyEntitlements(ctx.supabase, ctx.user.id);
      if (!entitlements.canAdvancedPortfolio) return NextResponse.json({ message: "Le portfolio avancé est disponible à partir de Premium.", requiredPlan: "PREMIUM" }, { status: 403 });
      const title = typeof body.title === "string" ? body.title.trim() : "";
      if (!title) return NextResponse.json({ message: "Le titre du cas est requis." }, { status: 400 });
      const { data, error } = await ctx.supabase.from("CareerPortfolioItem").insert({
        id: crypto.randomUUID(), userId: ctx.user.id, title,
        role: typeof body.role === "string" ? body.role.trim() : null,
        objective: typeof body.objective === "string" ? body.objective.trim() : null,
        actions: typeof body.actions === "string" ? body.actions.trim() : null,
        result: typeof body.result === "string" ? body.result.trim() : null,
        contribution: typeof body.contribution === "string" ? body.contribution.trim() : null,
        technologies: Array.isArray(body.technologies) ? body.technologies.slice(0, 12) : [],
        provenance: body.provenance && ["DECLARED","DOCUMENTED","AI_EVALUATED","CONVERGENT"].includes(body.provenance) ? body.provenance : "DECLARED",
        acceptedByUser: body.acceptedByUser !== false, visibleOnCv: body.visibleOnCv === true, visibleOnPortfolio: body.visibleOnPortfolio === true,
        sourceUrl: typeof body.sourceUrl === "string" ? body.sourceUrl.trim() : null,
      }).select("*").single();
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, portfolioItem: data }, { status: 201 });
    }

    if (body.action === "QUANTIFY_EVIDENCE") {
      const { quantifyCareerEvidence } = await import("@/lib/careerJourney");
      const ids = Array.isArray(body.evidenceIds) ? body.evidenceIds.filter((id: unknown) => typeof id === "string").slice(0, 20) : [];
      const { data: evidence, error } = await ctx.supabase.from("CareerEvidence").select("*").eq("userId", ctx.user.id).in("id", ids);
      if (error) throw new Error(error.message);
      const normalized = (evidence ?? []).map((e: any) => ({ kind: e.metadata?.terrainKind ?? e.type, title: e.title, description: e.description, source: e.metadata?.source, metric: e.metadata?.metric, value: e.metadata?.value, unit: e.metadata?.unit, verified: e.verified }));
      const quantified = quantifyCareerEvidence({ action: typeof body.actionLabel === "string" ? body.actionLabel : "Réalisation professionnelle", context: body.context, evidence: normalized });
      return NextResponse.json({ ok: true, quantified });
    }

    if (body.action === "CREATE_SCENARIO") {
      const entitlements = await getCareerJourneyEntitlements(ctx.supabase, ctx.user.id);
      if (!entitlements.canScenarioSimulation) return NextResponse.json({ message: "La simulation de trajectoire avancée est disponible à partir de Premium.", requiredPlan: "PREMIUM" }, { status: 403 });
      const targetRole = typeof body.targetRole === "string" ? body.targetRole.trim() : "";
      if (!targetRole) return NextResponse.json({ message: "Le rôle cible est requis." }, { status: 400 });
      const { data, error } = await ctx.supabase.from("CareerPathScenario").insert({
        id: crypto.randomUUID(), journeyId: ctx.journey.id, title: body.title?.trim() || `Scénario — ${targetRole}`,
        targetRole, assumptions: body.assumptions ?? null, gaps: body.gaps ?? null, steps: body.steps ?? null, constraints: body.constraints ?? null,
      }).select("*").single();
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, scenario: data }, { status: 201 });
    }

    return NextResponse.json({ ok: true, journey: ctx.journey });
  } catch (error: any) {
    return NextResponse.json({ message: error?.message ?? "Impossible d'enregistrer Career Journey." }, { status: error?.status ?? 500 });
  }
}
