import {NextRequest,NextResponse} from "next/server";
import {authUser,adminClient,ensureUser,requireRole} from "../../../../../lib/mobilityB4Server";
export async function POST(req:NextRequest){
 try{
  const au=await authUser(req);if(!au)return NextResponse.json({message:"Session requise."},{status:401});
  const sb=adminClient(),u=await ensureUser(sb,au);
  const denied=requireRole(u,["ADMIN"]);if(denied)return NextResponse.json({message:denied.error},{status:denied.status});
  const b=await req.json().catch(()=>({})),id=String(b.requestId||"").trim();
  if(!/^[0-9a-f-]{36}$/i.test(id))return NextResponse.json({message:"Dossier invalide."},{status:400});
  const {data,error}=await sb.from("MobilityRequest").select("id,status,eligibilityStatus,recruiterGuaranteed").eq("id",id).maybeSingle();
  if(error)throw new Error(error.message);
  if(!data)return NextResponse.json({message:"Dossier introuvable."},{status:404});
  if(data.eligibilityStatus!=="ELIGIBLE"||data.recruiterGuaranteed!==true)return NextResponse.json({message:"Éligibilité et garantie requises."},{status:422});
  // Do not manufacture PAID or a credential. Both environments lack the
  // pass persistence fields; the existing approved payment contract must be reconciled.
  return NextResponse.json({message:"Émission du pass indisponible : validation du financement et stockage du pass requis.",code:"MOBILITY_PASS_RELEASE_BLOCKED"},{status:503});
 }catch(e){return NextResponse.json({message:e instanceof Error?e.message:"Pass impossible."},{status:500});}
}
