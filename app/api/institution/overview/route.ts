import {NextRequest,NextResponse} from "next/server";
import {adminClient,getAuthUser} from "@/lib/server-auth";
import {getUserMobilityInstitutionIds} from "@/lib/mobilityAccess";
import {selectInstitutionScope} from "@/lib/institution-scope";
import {JOBLY_IDENTITY_V2} from "@/lib/identity-v2";
import {MANAGED_ACTIVATION_ENABLED} from "@/lib/managed-activation-policy";
export const dynamic="force-dynamic";
const reply=(body:Record<string,unknown>,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
export async function GET(request:NextRequest){
 if(!JOBLY_IDENTITY_V2&&!MANAGED_ACTIVATION_ENABLED)return reply({message:"Espace non disponible."},404);
 try{
  const auth=await getAuthUser(request);
  if(!auth)return reply({message:"Session requise."},401);
  const db=adminClient();
  const actor=await db.from("User").select("id").eq("authUserId",auth.id).maybeSingle();
  if(actor.error)throw Error("IDENTITY_LOOKUP");
  if(!actor.data)return reply({message:"Habilitation institutionnelle requise."},403);
  const ids=await getUserMobilityInstitutionIds(db,actor.data.id);
  if(!ids.length)return reply({message:"Habilitation institutionnelle requise."},403);
  const allowed=await db.from("Institution").select("id,name,city,type,active").in("id",ids).eq("active",true);
  if(allowed.error)throw Error("INSTITUTION_LOOKUP");
  const scope=selectInstitutionScope(allowed.data||[],request.nextUrl.searchParams.get("institutionId"));
  if(!scope)return reply({message:"Institution non autorisée."},403);
  const institutionId=scope.institution.id;
  // Only aggregates from the institution's explicitly linked profiles.
  // Never expose profile identifiers or turn a failed query into a zero.
  const profileIds=new Set<string>();
  for(let offset=0;;offset+=500){
   const page=await db.from("Profile").select("id,userId").eq("institutionId",institutionId).order("id").range(offset,offset+499);
   if(page.error)throw Error("PROFILE_LOOKUP");
   for(const row of page.data||[])if(row.userId)profileIds.add(row.userId);
   if((page.data||[]).length<500)break;
   if(offset>=9500)throw Error("AGGREGATE_LIMIT");
  }
  const profiles=[...profileIds];
  let applications=0,journeys=0,currentApplications=0,previousApplications=0;
  const now=new Date(),recent=new Date(now.getTime()-30*86400000).toISOString(),prior=new Date(now.getTime()-60*86400000).toISOString();
  for(let i=0;i<profiles.length;i+=100){
   const chunk=profiles.slice(i,i+100);
   const queries=await Promise.all([
    db.from("Application").select("id",{count:"exact",head:true}).in("userId",chunk),
    db.from("CareerJourney").select("id",{count:"exact",head:true}).in("userId",chunk),
    db.from("Application").select("id",{count:"exact",head:true}).in("userId",chunk).gte("createdAt",recent).lte("createdAt",now.toISOString()),
    db.from("Application").select("id",{count:"exact",head:true}).in("userId",chunk).gte("createdAt",prior).lt("createdAt",recent)
   ]);
   if(queries.some(q=>q.error||q.count===null))throw Error("AGGREGATE_QUERY");
   applications+=queries[0].count!;journeys+=queries[1].count!;currentApplications+=queries[2].count!;previousApplications+=queries[3].count!;
  }
  const [programs,communications]=await Promise.all([
   db.from("MobilityProgram").select("id",{count:"exact",head:true}).eq("institutionId",institutionId),
   db.from("InstitutionCommunication").select("id",{count:"exact",head:true}).eq("institutionId",institutionId)
  ]);
  if(programs.error||communications.error||programs.count===null||communications.count===null)throw Error("MOBILITY_AGGREGATE");
  return reply({...scope,kpis:{beneficiaries:profiles.length,applications,journeys,programs:programs.count,communications:communications.count},
   performance:{currentApplications,previousApplications,evolutionPercent:previousApplications===0?null:Math.round((currentApplications-previousApplications)*100/previousApplications),scope:"CURRENT_LINKED_PROFILES"},
   unavailable:["partnerships","projects","reports","targets","historicalBeneficiaries"]});
 }catch{return reply({message:"Données institutionnelles momentanément indisponibles."},503);}
}
