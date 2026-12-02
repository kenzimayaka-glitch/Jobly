import {NextRequest,NextResponse} from "next/server";
import crypto from "node:crypto";
import {authUser,adminClient,ensureUser,requireRole} from "../../../../../lib/mobilityB4Server";
export async function POST(req:NextRequest){
 const headers={"Cache-Control":"private, no-store"};
 try{
  const au=await authUser(req);if(!au)return NextResponse.json({message:"Session requise."},{status:401,headers});
  const sb=adminClient(),u=await ensureUser(sb,au);
  const denied=requireRole(u,["ADMIN"]);if(denied)return NextResponse.json({message:denied.error},{status:denied.status,headers});
  const b=await req.json().catch(()=>({})),id=String(b.requestId||"").trim();
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return NextResponse.json({message:"Dossier invalide."},{status:400,headers});
  const {data,error}=await sb.rpc("mobility_issue_pass",{p_request_id:id,p_admin_user_id:String(u.id),p_code:"JOBLY-MOB-"+crypto.randomBytes(16).toString("hex")});
  if(error){
    const msg=String(error.message||"");
    if(msg.includes("MOBILITY_ADMIN_REQUIRED"))return NextResponse.json({message:"Accès refusé."},{status:403,headers});
    if(msg.includes("MOBILITY_REQUEST_NOT_FOUND"))return NextResponse.json({message:"Dossier introuvable."},{status:404,headers});
    if(msg.includes("MOBILITY_PASS_FUNDING_NOT_VERIFIED"))return NextResponse.json({message:"Éligibilité, garantie, subvention et financement intégral vérifié requis."},{status:422,headers});
    return NextResponse.json({message:"Émission du pass indisponible."},{status:503,headers});
  }
  if(!data?.passCode)return NextResponse.json({message:"Émission du pass indisponible."},{status:503,headers});
  return NextResponse.json({passCode:data.passCode,passUsages:data.passUsages,reused:data.reused,message:data.reused?"Pass existant conservé.":"Pass émis; aucun paiement créé."},{status:data.reused?200:201,headers});
 }catch{return NextResponse.json({message:"Pass indisponible."},{status:503,headers});}
}
