import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { requirePremium, authUser, adminClient, ensureUser } from "../../../../lib/mobilityB4Server";
import { CAMEROON_CITIES, calculateMobilityCosts, type CameroonCityKey } from "../../../../lib/gps";
import { calculateMobilityEligibility } from "../../../../lib/mobilityEligibility";

import { readAcceptedMobilityOffer } from "../../../../lib/mobilityOffer";

export async function GET(req: NextRequest) {
  try {
    const auth = await authUser(req);
    if (!auth) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const db = adminClient();
    const user = await ensureUser(db, auth);
    let requestId=req.nextUrl.searchParams.get("requestId");
    const current=req.nextUrl.searchParams.get("current");
    if((current!==null&&current!=="1")||(!requestId&&current!=="1")||(requestId&&current!==null))return NextResponse.json({message:"Sélection du dossier invalide."},{status:400,headers:{"Cache-Control":"private, no-store"}});
    let query=db.from("MobilityRequest").select("*").eq("userId",user.id);
    if(requestId)query=query.eq("id",requestId);else query=query.order("createdAt",{ascending:false}).order("id",{ascending:false}).limit(1);
    const {data:request,error:requestError}=await query.maybeSingle();
    if (requestError) throw new Error(requestError.message);
    if (!request) return NextResponse.json({ message: "Dossier Mobility introuvable." }, { status: 404,headers:{"Cache-Control":"private, no-store"} });
    requestId=request.id;
    if(!requestId)throw Error("Identifiant du dossier absent.");
    const [{ data: costs, error: costsError }, { data: decisions, error: decisionError }, { data: applications, error: applicationError }] = await Promise.all([
      db.from("MobilityCostItem").select("id,category,amount,currency,source,confidence,eligibilityStatus").eq("mobilityRequestId", requestId),
      db.from("MobilityEligibilityDecision").select("id,version,status,approvedSalary,salaryCurrency,totalMobilityCost,thresholdPercent,maximumEligibleCost,burdenPercent,reason,missingInformation,calculatedAt").eq("mobilityRequestId", requestId).order("calculatedAt", { ascending: false }).limit(1),
      db.from("MobilityProgramApplication").select("id,programId,status,submittedAt,decidedAt,decisionReason,MobilityProgram(code,name)").eq("mobilityRequestId", requestId).eq("applicantUserId", user.id).order("submittedAt", { ascending: false }),
    ]);
    if (costsError) throw new Error(costsError.message);
    if (decisionError) throw new Error(decisionError.message);
    if (applicationError) throw new Error(applicationError.message);
    const allocations=await db.from("MobilityFundingAllocation").select("id,status,approvedAmount,currency").eq("mobilityRequestId",requestId);
    if(allocations.error)throw new Error(allocations.error.message);
    const ids=(allocations.data||[]).map((a:{id:string})=>a.id);
    const plans=ids.length?await db.from("MobilityRepaymentPlan").select("id,allocationId,totalAmount,currency,installmentCount,installmentAmount,startAt,status").in("allocationId",ids):{data:[],error:null};
    if(plans.error)throw new Error(plans.error.message);
    const payments=ids.length?await db.from("MobilityFundingTransaction").select("allocationId,amount").in("allocationId",ids).eq("transactionType","REPAYMENT").eq("status","EXECUTED"):{data:[],error:null};
    if(payments.error)throw new Error(payments.error.message);
    const repaymentPlans=(plans.data||[]).map((p:any)=>({...p,paidAmount:(payments.data||[]).filter((t:any)=>t.allocationId===p.allocationId).reduce((sum:number,t:any)=>sum+Number(t.amount),0)}));
    return NextResponse.json({ request, costs: costs || [], decision: decisions?.[0] || null, programApplications: applications || [], allocations:allocations.data||[], repaymentPlans },{headers:{"Cache-Control":"private, no-store"}});
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Dossier Mobility indisponible." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const gate = await requirePremium(req);
    if ("error" in gate) return NextResponse.json({ message: gate.error }, { status: gate.status });

    const body = await req.json();
    const applicationId = String(body.applicationId || "").trim();
    const nativeRequestId=body.requestId;
    if(nativeRequestId!==undefined&&(typeof nativeRequestId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(nativeRequestId)))return NextResponse.json({message:"Identifiant de demande invalide."},{status:400});
    const depart = String(body.departKey || "YAOUNDE") as CameroonCityKey;
    const arrivee = String(body.arriveeKey || "DOUALA") as CameroonCityKey;
    const housingType = String(body.typeLocal || "CHAMBRE");

    if (!applicationId) {
      return NextResponse.json({ message: "Une candidature avec offre acceptée est nécessaire pour ouvrir Mobility." }, { status: 400 });
    }
    if (!CAMEROON_CITIES[depart] || !CAMEROON_CITIES[arrivee]) {
      return NextResponse.json({ message: "Ville de départ ou d'arrivée invalide." }, { status: 400 });
    }
    if (!["CHAMBRE", "STUDIO", "APPART"].includes(housingType)) {
      return NextResponse.json({ message: "Type de logement invalide." }, { status: 400 });
    }

    const { data: application, error: applicationError } = await gate.sb.from("Application")
      .select("id,userId,recruiterJobId,status")
      .eq("id", applicationId)
      .eq("userId", gate.user.id)
      .maybeSingle();
    if (applicationError) throw new Error("APPLICATION_LOOKUP_FAILED: " + applicationError.message);
    if (!application) return NextResponse.json({ message: "Candidature introuvable pour ce Talent." }, { status: 404 });

    const offer = await readAcceptedMobilityOffer(gate.sb, application.id);
    if (!offer) {
      return NextResponse.json({
        message: "Aucune offre recruteur acceptée avec salaire approuvé n'est rattachée à cette candidature. Mobility ne peut pas utiliser un salaire saisi par le Talent.",
      }, { status: 422 });
    }

    const { data: recruiterJob, error: jobError } = application.recruiterJobId
      ? await gate.sb.from("RecruiterJob").select("recruiterUserId,companyName,location").eq("id", application.recruiterJobId).maybeSingle()
      : { data: null, error: null };
    if (jobError) throw new Error("RECRUITER_JOB_LOOKUP_FAILED: " + jobError.message);
    if (!recruiterJob?.recruiterUserId) {
      return NextResponse.json({ message: "Le recruteur responsable de cette candidature ne peut pas être identifié." }, { status: 422 });
    }

    const { data: agreement, error: agreementError } = await gate.sb.from("MobilityCompanyAgreement")
      .select("id,recruiterUserId,accepted,repaymentGuaranteed,payrollDeductionMonths")
      .eq("recruiterUserId", recruiterJob.recruiterUserId)
      .eq("accepted", true)
      .eq("repaymentGuaranteed", true)
      .order("acceptedAt", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (agreementError) throw new Error("COMPANY_AGREEMENT_LOOKUP_FAILED: " + agreementError.message);
    if (!agreement) {
      return NextResponse.json({
        message: "La convention Mobility de l'employeur n'est pas encore acceptée. Le Talent ne peut pas être présenté comme éligible.",
        reason: "COMPANY_MOBILITY_AGREEMENT_REQUIRED",
      }, { status: 422 });
    }

    const salary = Number(offer.salaryProposed);
    const salaryCurrency = String(offer.salaryCurrency || "XAF").trim().toUpperCase();
    const costs = calculateMobilityCosts(depart, arrivee, housingType as "CHAMBRE" | "STUDIO" | "APPART", salary);
    const mobilityCosts = [
      { category: "TRANSPORT" as const, amount: costs.transportCost, currency: "XAF", source: "SYSTEM_ESTIMATE" as const },
      { category: "HOUSING" as const, amount: costs.housingCost * 2, currency: "XAF", source: "SYSTEM_ESTIMATE" as const },
      { category: "INSTALLATION" as const, amount: costs.movingCost, currency: "XAF", source: "SYSTEM_ESTIMATE" as const },
    ];
    const eligibility = calculateMobilityEligibility({
      approvedSalary: salary,
      salaryCurrency,
      costs: mobilityCosts,
      companyMobilityAgreementAccepted: true,
      recruiterGuaranteeAccepted: false,
      userCreatedAt: gate.user.createdAt,
      repaymentMonths: Number(agreement.payrollDeductionMonths || 3),
      thresholdPercent: 50,
    });

    const requestId = nativeRequestId ?? crypto.randomUUID();
    const status = eligibility.status === "INELIGIBLE" ? "INELIGIBLE" : "DRAFT";
    const { data: request, error: requestError } = await gate.sb.from("MobilityRequest").insert({
      id: requestId,
      userId: gate.user.id,
      applicationId: application.id,
      recruiterUserId: recruiterJob.recruiterUserId,
      companyAgreementId: agreement.id,
      departCity: CAMEROON_CITIES[depart].name,
      arriveeCity: CAMEROON_CITIES[arrivee].name,
      departLat: CAMEROON_CITIES[depart].lat,
      departLng: CAMEROON_CITIES[depart].lng,
      arriveeLat: CAMEROON_CITIES[arrivee].lat,
      arriveeLng: CAMEROON_CITIES[arrivee].lng,
      distanceKm: costs.distanceKm,
      housingType,
      salary,
      salaryApproved: salary,
      salaryCurrency,
      salarySource: "RECRUITER_OFFER",
      costTotal: costs.total,
      costMonthly: costs.monthly,
      mobilityFit: costs.mobilityFit,
      eligibilityThresholdPercent: eligibility.thresholdPercent,
      eligibilityBurdenPercent: eligibility.burdenPercent,
      eligibilityStatus: eligibility.status,
      eligibilityReason: eligibility.reason,
      eligibilityCalculatedAt: eligibility.calculatedAt,
      eligibilityVersion: eligibility.version,
      status,
      currentStep: 1,
      subventionPercent: 0,
      recruiterGuaranteed: false,
      cniWatermarked: false,
    }).select("*").single();
    if(requestError?.code==="23505"&&nativeRequestId)return NextResponse.json({message:"Demande déjà soumise ou en cours de vérification."},{status:409,headers:{"Cache-Control":"private, no-store"}});
    if (requestError) throw new Error("MOBILITY_REQUEST_CREATE_FAILED: " + requestError.message);

    const { error: costsError } = await gate.sb.from("MobilityCostItem").insert(
      mobilityCosts.map((item) => ({
        mobilityRequestId: requestId,
        category: item.category,
        amount: item.amount,
        currency: item.currency,
        source: item.source,
        eligibilityStatus: "PENDING",
      })),
    );
    if (costsError) {
      await gate.sb.from("MobilityRequest").delete().eq("id", requestId).eq("userId", gate.user.id);
      throw new Error("MOBILITY_COSTS_SAVE_FAILED: " + costsError.message);
    }

    const { error: decisionError } = await gate.sb.from("MobilityEligibilityDecision").insert({
      mobilityRequestId: requestId,
      version: eligibility.version,
      status: eligibility.status,
      approvedSalary: salary,
      salaryCurrency,
      totalMobilityCost: eligibility.totalMobilityCost,
      thresholdPercent: eligibility.thresholdPercent,
      maximumEligibleCost: eligibility.maximumEligibleCost,
      burdenPercent: eligibility.burdenPercent,
      companyMobilityAgreementAccepted: eligibility.companyMobilityAgreementAccepted,
      recruiterGuaranteeAccepted: eligibility.recruiterGuaranteeAccepted,
      repaymentMonths: eligibility.repaymentMonths,
      repaymentMonthlyAmount: eligibility.repaymentMonthlyAmount,
      reason: eligibility.reason,
      missingInformation: eligibility.missingInformation,
      calculatedAt: eligibility.calculatedAt,
    });
    if (decisionError) {
      await gate.sb.from("MobilityRequest").delete().eq("id", requestId).eq("userId", gate.user.id);
      throw new Error("MOBILITY_ELIGIBILITY_SAVE_FAILED: " + decisionError.message);
    }

    return NextResponse.json({
      request,
      costs,
      eligibility,
      recruiterGuaranteeRequired: eligibility.status === "NEEDS_INFO",
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json({
      message: error instanceof Error ? error.message : "Création du dossier Mobility impossible.",
    }, { status: 500 });
  }
}
