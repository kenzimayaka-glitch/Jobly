import {NextRequest,NextResponse} from "next/server";
import {adminClient,getAuthUser} from "@/lib/server-auth";
import {referralUrl} from "@/lib/site";

export const dynamic="force-dynamic";
const reply=(body:Record<string,unknown>,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});

// B6 projection only: do not provision a User or Partner from this read.
// Preserve multi-profile ownership; navigation is not an authorization grant.
export async function GET(request:NextRequest){
 try{
  const auth=await getAuthUser(request);
  if(!auth)return reply({message:"Session requise."},401);
  const db=adminClient();
  const actor=await db.from("User").select("id").eq("authUserId",auth.id).maybeSingle();
  if(actor.error)throw Error("IDENTITY_LOOKUP");
  if(!actor.data?.id)return reply({message:"Profil partenaire requis."},403);
  const partner=await db.from("Partner").select("referralCode").eq("userId",actor.data.id).maybeSingle();
  if(partner.error)throw Error("PARTNER_LOOKUP");
  if(!partner.data)return reply({message:"Profil partenaire requis."},403);
  const code=partner.data.referralCode;
  if(typeof code!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(code))throw Error("REFERRAL_CODE");
  const link=referralUrl(code);
  const url=new URL(link);
  if(url.protocol!=="https:"||url.username||url.password||url.hash||url.pathname!=="/join"||url.search!=="?ref="+encodeURIComponent(code)||link.length>512)throw Error("REFERRAL_URL");
  return reply({route:"/partner/referral",code,link});
 }catch{return reply({message:"Parrainage momentanément indisponible."},503);}
}
