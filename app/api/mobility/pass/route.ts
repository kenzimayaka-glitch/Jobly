import {NextRequest,NextResponse} from "next/server";
import {authUser,adminClient,ensureUser} from "../../../../lib/mobilityB4Server";
export const dynamic="force-dynamic";
export async function GET(req:NextRequest){
 const headers={"Cache-Control":"private, no-store"};
 try{
  const au=await authUser(req);if(!au)return NextResponse.json({message:"Session requise."},{status:401,headers});
  const db=adminClient(),user=await ensureUser(db,au);
  let query=db.from("MobilityRequest").select("id").eq("userId",user.id);
  const id=req.nextUrl.searchParams.get("requestId");
  if(id){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return NextResponse.json({message:"Dossier invalide."},{status:400,headers});query=query.eq("id",id);}
  const {data:request,error}=await query.order("updatedAt",{ascending:false}).limit(1).maybeSingle();
  if(error)throw Error("REQUEST_LOOKUP");
  if(!request)return NextResponse.json({pass:null},{status:id?404:200,headers});
  const ready=await db.rpc("mobility_pass_ready",{p_request_id:request.id});
  if(ready.error)throw Error("PASS_GATE");
  if(ready.data!==true)return NextResponse.json({pass:null},{headers});
  const result=await db.from("MobilityPass").select("passCode,passUsages").eq("mobilityRequestId",request.id).maybeSingle();
  if(result.error)throw Error("PASS_LOOKUP");
  return NextResponse.json({pass:result.data},{headers});
 }catch{return NextResponse.json({message:"Pass indisponible."},{status:503,headers});}
}
