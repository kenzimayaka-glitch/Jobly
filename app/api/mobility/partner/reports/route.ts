import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { authUser, adminClient, ensureUser } from "../../../../../lib/mobilityB4Server";
import {
  getInstitutionMobilityRequestIds,
  getRecruiterMobilityRequestIds,
  getUserMobilityInstitutionIds,
  getMobilityProviderRequestIds,
} from "../../../../../lib/mobilityAccess";

export async function GET(req: NextRequest) {
  try {
    const auth = await authUser(req);
    if (!auth) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const sb = adminClient();
    const user = await ensureUser(sb, auth);
    const nativeRaw=req.nextUrl.searchParams.get("nativePage");
    if(nativeRaw!==null&&!/^[1-9][0-9]{0,4}$/.test(nativeRaw))return NextResponse.json({message:"Page invalide."},{status:400,headers:{"Cache-Control":"private, no-store"}});
    const nativePage=nativeRaw===null?null:Number(nativeRaw);
    const pageSize=50;
    if(nativePage!==null){
      if(req.nextUrl.searchParams.get("format")!=="json")return NextResponse.json({message:"Format invalide."},{status:400});
      const p=await sb.from("MobilityServiceProvider").select("id,providerType,status,kycStatus").eq("userId",user.id).maybeSingle();
      if(p.error)throw Error("PROVIDER_LOOKUP");
      const provider=p.data;
      if(!provider||provider.status!=="ACTIVE"||provider.kycStatus!=="VERIFIED"||!["FINANCE","HOUSING","TRANSPORT"].includes(provider.providerType))return NextResponse.json({message:"Prestataire vérifié et actif requis."},{status:403,headers:{"Cache-Control":"private, no-store"}});
      // Reverse relation is an inner join on the same canonical assignment FK; one row per request.
      const result=await sb.from("MobilityRequest").select("id,departCity,arriveeCity,distanceKm,costTotal,subventionPercent,status,eligibilityStatus,eligibilityBurdenPercent,recruiterGuaranteed,createdAt,MobilityProviderAssignment!inner(providerId,status,MobilityProviderService!inner(serviceType))",{count:"exact"})
        .eq("MobilityProviderAssignment.providerId",provider.id)
        .not("MobilityProviderAssignment.status","in",'("DECLINED","CANCELLED")')
        .eq("MobilityProviderAssignment.MobilityProviderService.serviceType",provider.providerType==="FINANCE"?"FINANCING":provider.providerType)
        .order("createdAt",{ascending:false}).order("id",{ascending:false}).range((nativePage-1)*pageSize,nativePage*pageSize-1);
      if(result.error)throw Error("PROVIDER_REPORT_LOOKUP");
      const count=result.count;
      if(typeof count!=="number"||!Number.isSafeInteger(count)||count<0||nativePage>Math.max(1,Math.ceil(count/pageSize)))return NextResponse.json({message:"Page indisponible."},{status:404,headers:{"Cache-Control":"private, no-store"}});
      const rows=(result.data||[]).map(({MobilityProviderAssignment,...row})=>row);
      return NextResponse.json({rows,pagination:{page:nativePage,hasPrevious:nativePage>1,hasNext:nativePage*pageSize<count}},{headers:{"Cache-Control":"private, no-store"}});
    }
    const role = String(user.role || "").toUpperCase();
    const isAdmin = role === "ADMIN";
    const isRecruiter = role === "RECRUITER";
    const requestIds = new Set<string>();

    if (!isAdmin) {
      const institutionIds = await getUserMobilityInstitutionIds(sb, String(user.id));
      for (const institutionId of institutionIds) {
        const ids = await getInstitutionMobilityRequestIds(sb, institutionId);
        ids.forEach((id) => requestIds.add(id));
      }

      if (isRecruiter) {
        const ids = await getRecruiterMobilityRequestIds(sb, String(user.id));
        ids.forEach((id) => requestIds.add(id));
      }

      const providerIds = await getMobilityProviderRequestIds(sb, String(user.id));
      providerIds.forEach((id) => requestIds.add(id));

      if (!institutionIds.length && !isRecruiter && !providerIds.length) {
        return NextResponse.json({
          message: "Aucun lien actif vers un dossier Mobility : institution, recrutement ou affectation prestataire vérifiée requis.",
        }, { status: 403 });
      }
    }

    let query = sb.from("MobilityRequest")
      .select("id,departCity,arriveeCity,distanceKm,costTotal,subventionPercent,status,eligibilityStatus,eligibilityBurdenPercent,recruiterGuaranteed,createdAt")
      .order("createdAt", { ascending: false });
    if (!isAdmin) {
      const ids = [...requestIds];
      if (ids.length === 0) {
        return exportRows([], req);
      }
      query = query.in("id", ids);
    }

    const { data, error } = await query;
    if (error) throw new Error("MOBILITY_REPORT_LOOKUP_FAILED: " + error.message);
    return exportRows(data || [], req);
  } catch (error) {
    return NextResponse.json({
      message: error instanceof Error ? error.message : "Rapport Mobility indisponible.",
    }, { status: 500 });
  }
}

async function exportRows(rows: any[], req: NextRequest) {
  const format = req.nextUrl.searchParams.get("format");
  if (format === "json") return NextResponse.json({ rows, count: rows.length });

  if (format === "xlsx") {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Mobility");
    worksheet.columns = [
      { header: "ID", key: "id" },
      { header: "Départ", key: "departCity" },
      { header: "Arrivée", key: "arriveeCity" },
      { header: "Distance km", key: "distanceKm" },
      { header: "Coût total", key: "costTotal" },
      { header: "Subvention %", key: "subventionPercent" },
      { header: "Éligibilité", key: "eligibilityStatus" },
      { header: "Charge %", key: "eligibilityBurdenPercent" },
      { header: "Statut", key: "status" },
      { header: "Créé le", key: "createdAt" },
    ];
    worksheet.addRows(rows);
    const buffer = await workbook.xlsx.writeBuffer();
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": "attachment; filename=jobly-mobility-report.xlsx",
      },
    });
  }

  const header = "id;depart;arrivee;distanceKm;costTotal;subventionPercent;eligibilityStatus;eligibilityBurdenPercent;status;createdAt\n";
  const csv = header + rows.map((row) => [
    row.id, row.departCity, row.arriveeCity, row.distanceKm, row.costTotal,
    row.subventionPercent, row.eligibilityStatus, row.eligibilityBurdenPercent, row.status, row.createdAt,
  ].map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(";")).join("\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=jobly-mobility-report.csv",
    },
  });
}
