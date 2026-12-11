import { NextRequest, NextResponse } from "next/server";
import { adminClient, authUser, ensureUser } from "../../../../lib/mobilityB4Server";

export async function GET(req: NextRequest) {
  try {
    const auth = await authUser(req);
    if (!auth) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const db = adminClient();
    await ensureUser(db, auth);
    const now = new Date();
    const nativeRaw=req.nextUrl.searchParams.get("nativePage");
    if(nativeRaw!==null){
      if(!/^[1-9][0-9]{0,4}$/.test(nativeRaw))return NextResponse.json({message:"Page invalide."},{status:400});
      const page=Number(nativeRaw),size=50,instant=now.toISOString();
      const {data,error,count}=await db.from("MobilityProgram").select("id,institutionId,code,name,description,capacity,budgetTotal,currency,eligibilityRule,fundingModel,startsAt,endsAt,commitmentVerifiedAt",{count:"exact"})
        .eq("status","ACTIVE").not("commitmentVerifiedAt","is",null).eq("currency","XAF").gt("budgetTotal",0)
        .not("code","ilike","%DEMO%").not("name","ilike","%DEMO%")
        .or("startsAt.is.null,startsAt.lte."+instant).or("endsAt.is.null,endsAt.gte."+instant)
        .order("createdAt",{ascending:false}).order("id",{ascending:false}).range((page-1)*size,page*size-1);
      if(error)throw Error("PROGRAM_PAGE");
      if(typeof count!=="number"||!Number.isSafeInteger(count)||count<0||page>Math.max(1,Math.ceil(count/size)))return NextResponse.json({message:"Page indisponible."},{status:404,headers:{"Cache-Control":"private, no-store"}});
      return NextResponse.json({programs:data||[],pagination:{page,hasPrevious:page>1,hasNext:page*size<count}},{headers:{"Cache-Control":"private, no-store"}});
    }
    const { data, error } = await db.from("MobilityProgram")
      .select("id,institutionId,code,name,description,capacity,budgetTotal,currency,eligibilityRule,fundingModel,startsAt,endsAt,commitmentVerifiedAt")
      .eq("status", "ACTIVE")
      .not("commitmentVerifiedAt", "is", null)
      .eq("currency", "XAF")
      .order("createdAt", { ascending: false });
    if (error) throw new Error(error.message);
    const programs = (data || []).filter((program: any) => {
      const label = String(program.code || "") + " " + String(program.name || "");
      return !label.toUpperCase().includes("DEMO")
        && (!program.startsAt || new Date(program.startsAt) <= now)
        && (!program.endsAt || new Date(program.endsAt) >= now)
        && Number(program.budgetTotal || 0) > 0;
    });
    return NextResponse.json({ programs });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Programmes Mobility indisponibles." }, { status: 500 });
  }
}
