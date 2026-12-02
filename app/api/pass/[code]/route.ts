import {NextRequest,NextResponse} from "next/server";
import {adminClient} from "../../../../lib/server-auth";
export const dynamic="force-dynamic";
export async function GET(_req:NextRequest,{params}:{params:Promise<{code:string}>}){
 const headers={"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"};
 const deny=()=>NextResponse.json({message:"Pass introuvable ou invalide."},{status:404,headers});
 try{
  const {code}=await params;
  if(!/^JOBLY-MOB-[0-9a-f]{32}$/.test(code))return deny();
  const db=adminClient();
  const {data,error}=await db.from("MobilityPass").select("mobilityRequestId,passCode,passUsages").eq("passCode",code).maybeSingle();
  if(error)return NextResponse.json({message:"Pass indisponible."},{status:503,headers});
  if(!data||data.passUsages<=0)return deny();
  const ready=await db.rpc("mobility_pass_ready",{p_request_id:data.mobilityRequestId});
  if(ready.error)return NextResponse.json({message:"Pass indisponible."},{status:503,headers});
  if(ready.data!==true)return deny();
  return NextResponse.json({pass:{passCode:data.passCode,passUsages:data.passUsages,status:"VALID"}},{headers});
 }catch{return NextResponse.json({message:"Pass indisponible."},{status:503,headers});}
}
