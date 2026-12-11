import {NextRequest,NextResponse} from "next/server";
import {authUser,adminClient,ensureUser} from "../../../../lib/mobilityB4Server";
import {readAcceptedMobilityOffer} from "../../../../lib/mobilityOffer";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store"};
export async function GET(req:NextRequest){
 try{
  const au=await authUser(req);if(!au)return NextResponse.json({message:"Session requise."},{status:401,headers});
  const sb=adminClient(),u=await ensureUser(sb,au);
  // Application status is not proof of accepted offer. Inspect the same offer records as submission.
  for(let offset=0;;offset+=50){
   const {data,error}=await sb.from("Application")
    .select("id,jobId,recruiterJobId,Job:jobId(id,location,companyId),RecruiterJob:recruiterJobId(id,location,companyName)")
    .eq("userId",u.id).not("recruiterJobId","is",null)
    .order("updatedAt",{ascending:false}).order("id",{ascending:true}).range(offset,offset+49);
   if(error)throw Error(error.message);
   for(const application of data||[]){
    const offer=await readAcceptedMobilityOffer(sb,application.id);
    if(offer)return NextResponse.json({application},{headers});
   }
   if(!data||data.length<50)return NextResponse.json({application:null},{headers});
  }
 }catch{return NextResponse.json({message:"Impossible de vérifier les offres acceptées."},{status:500,headers});}
}
