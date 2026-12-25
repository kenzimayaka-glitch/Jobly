import { housingUpdate } from "../../../../../lib/mobilityDesk";
import { NextRequest, NextResponse } from "next/server";
import { adminClient, authUser, ensureUser } from "../../../../../lib/mobilityB4Server";

const serviceForProvider: Record<string, string> = {
  FINANCE: "FINANCING",
  HOUSING: "HOUSING",
  TRANSPORT: "TRANSPORT",
};

export async function GET(req: NextRequest) {
  try {
    const auth = await authUser(req);
    if (!auth) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const db = adminClient();
    const user = await ensureUser(db, auth);
    const { data: provider, error: providerError } = await db.from("MobilityServiceProvider")
      .select("id,providerType,status,kycStatus")
      .eq("userId", user.id)
      .maybeSingle();
    if (providerError) throw new Error(providerError.message);
    if (!provider || provider.status !== "ACTIVE" || provider.kycStatus !== "VERIFIED") {
      return NextResponse.json({ message: "Prestataire Mobility vérifié et actif requis." }, { status: 403 });
    }
    const nativeRaw=req.nextUrl.searchParams.get("nativePage");
    if(nativeRaw!==null&&!/^[1-9][0-9]{0,4}$/.test(nativeRaw))return NextResponse.json({message:"Page invalide."},{status:400,headers:{"Cache-Control":"private, no-store"}});
    const nativePage=nativeRaw===null?null:Number(nativeRaw);
    const pageSize=50;
    let query=db.from("MobilityProviderService")
      .select("id,serviceType,title,description,city,priceAmount,currency,serviceCapacity,status,createdAt,updatedAt",nativePage===null?{}:{count:"exact"})
      .eq("providerId",provider.id).order("createdAt",{ascending:false}).order("id",{ascending:false});
    if(nativePage!==null)query=query.range((nativePage-1)*pageSize,nativePage*pageSize-1);
    const {data,error,count}=await query;
    if (error) throw new Error(error.message);
    if(nativePage!==null){if(typeof count!=="number"||!Number.isSafeInteger(count)||count<0||nativePage>Math.max(1,Math.ceil(count/pageSize)))return NextResponse.json({message:"Page indisponible."},{status:404,headers:{"Cache-Control":"private, no-store"}});return NextResponse.json({services:data||[],pagination:{page:nativePage,hasPrevious:nativePage>1,hasNext:nativePage*pageSize<count}},{headers:{"Cache-Control":"private, no-store"}});}
    return NextResponse.json({ services: data || [] },{headers:{"Cache-Control":"private, no-store"}});
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Catalogue indisponible." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await authUser(req);
    if (!auth) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const db = adminClient();
    const user = await ensureUser(db, auth);
    const { data: provider, error: providerError } = await db.from("MobilityServiceProvider")
      .select("id,providerType,status,kycStatus")
      .eq("userId", user.id)
      .maybeSingle();
    if (providerError) throw new Error(providerError.message);
    if (!provider || provider.status !== "ACTIVE" || provider.kycStatus !== "VERIFIED") {
      return NextResponse.json({ message: "Prestataire Mobility vérifié et actif requis avant publication d'un service." }, { status: 403 });
    }
    const body = await req.json().catch(() => ({}));
    const title = String(body.title || "").trim();
    const city = String(body.city || "").trim();
    const description = String(body.description || "").trim();
    const priceAmount = body.priceAmount === null || body.priceAmount === "" || body.priceAmount === undefined
      ? null : Number(body.priceAmount);
    const serviceCapacity = body.serviceCapacity === null || body.serviceCapacity === "" || body.serviceCapacity === undefined
      ? null : Number(body.serviceCapacity);
    const currency = String(body.currency || "XAF").toUpperCase();
    if (!title || !city) return NextResponse.json({ message: "Titre et ville requis." }, { status: 400 });
    if (priceAmount !== null && (!Number.isFinite(priceAmount) || priceAmount < 0)) {
      return NextResponse.json({ message: "Prix invalide." }, { status: 400 });
    }
    if (serviceCapacity !== null && (!Number.isInteger(serviceCapacity) || serviceCapacity < 0)) {
      return NextResponse.json({ message: "Capacité invalide." }, { status: 400 });
    }
    if (currency !== "XAF") return NextResponse.json({ message: "Les tarifs Mobility sont actuellement libellés en XAF." }, { status: 400 });
    const serviceType = serviceForProvider[String(provider.providerType)];
    const { data, error } = await db.from("MobilityProviderService").insert({
      providerId: provider.id,
      serviceType,
      title,
      description: description || null,
      city,
      priceAmount,
      currency,
      serviceCapacity,
      status: "ACTIVE",
      termsVersion: "JOBLY-MOBILITY-SERVICE-2026-11-05-v1",
    }).select("id,serviceType,title,description,city,priceAmount,currency,serviceCapacity,status,createdAt").single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ service: data }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Publication du service impossible." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await authUser(req);
    if (!auth) return NextResponse.json({ message: "Session requise." }, { status: 401 });
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ message: "Identifiant de service requis." }, { status: 400 });
    const db = adminClient();
    const user = await ensureUser(db, auth);
    const { data: provider, error: providerError } = await db.from("MobilityServiceProvider")
      .select("id")
      .eq("userId", user.id)
      .maybeSingle();
    if (providerError) throw new Error(providerError.message);
    if (!provider) return NextResponse.json({ message: "Prestataire introuvable." }, { status: 403 });
    const { data, error } = await db.from("MobilityProviderService")
      .update({ status: "ARCHIVED", updatedAt: new Date().toISOString() })
      .eq("id", id)
      .eq("providerId", provider.id)
      .select("id,status")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return NextResponse.json({ message: "Service introuvable." }, { status: 404 });
    return NextResponse.json({ service: data });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Archivage impossible." }, { status: 500 });
  }
}

export async function PATCH(req:NextRequest){
  const result=(data:object,status:number)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
  try{
    const auth=await authUser(req);
    if(!auth)return result({message:"Session requise."},401);
    const db=adminClient();
    const user=await ensureUser(db,auth);
    const provider=await db.from("MobilityServiceProvider").select("id")
      .eq("userId",user.id).eq("providerType","HOUSING").eq("kycStatus","VERIFIED").eq("status","ACTIVE").maybeSingle();
    if(provider.error)throw Error();
    if(!provider.data)return result({message:"Prestataire logement requis."},403);
    const body=await req.json().catch(()=>null);
    const update=body&&typeof body==="object"?housingUpdate(body):null;
    if(!update)return result({message:"Modification invalide."},422);
    const service=await db.from("MobilityProviderService")
      .update({...update.patch,updatedAt:new Date().toISOString()})
      .eq("id",update.id).eq("providerId",provider.data.id).eq("serviceType","HOUSING")
      .eq("currency","XAF").in("status",["ACTIVE","PAUSED"]).eq("updatedAt",update.updatedAt)
      .select("id,serviceType,title,description,city,priceAmount,currency,serviceCapacity,status,createdAt,updatedAt").maybeSingle();
    if(service.error)throw Error();
    if(!service.data)return result({message:"Logement indisponible ou changé. Actualisez."},409);
    return result({service:service.data},200);
  }catch{return result({message:"Modification impossible."},500)}
}
