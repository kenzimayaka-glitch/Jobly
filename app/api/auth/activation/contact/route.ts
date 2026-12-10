import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {adminClient} from "@/lib/server-auth";
import {enforceApiRateLimit} from "@/lib/server-security";
import {canonicalJoblyIdentifier} from "@/lib/identity-v2";
import {MANAGED_ACTIVATION_ENABLED} from "@/lib/managed-activation-policy";
import {isProviderEmailOtp} from "@/lib/recovery-policy";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(body:Record<string,unknown>,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const generic="Si votre accès est configuré, un code sera envoyé à l’adresse associée.";
const invalid=()=>reply({message:"Code invalide, expiré ou compte indisponible."},400);
export async function POST(req:NextRequest){
 if(!MANAGED_ACTIVATION_ENABLED)return reply({message:"Activation indisponible."},503);
 if(req.headers.get("origin")!==req.nextUrl.origin||!req.headers.get("content-type")?.startsWith("application/json"))return reply({message:"Requête non autorisée."},403);
 try{
  const body=await req.json(),identifier=canonicalJoblyIdentifier(body.identifier);
  if(!identifier||!["request","verify"].includes(body.action))return invalid();
  const db=adminClient(),requesting=body.action==="request";
  const limited=await enforceApiRateLimit(req,db,{scope:requesting?"managed-contact-request":"managed-contact-verify",identity:identifier,accountWindows:[{limit:requesting?3:5,windowSeconds:600},{limit:requesting?8:15,windowSeconds:86400}],ipWindows:[{limit:30,windowSeconds:600}],requireIp:true});
  if(limited)return limited;
  const user=await db.from("User").select("id,authUserId,email").eq("username",identifier).maybeSingle();
  if(user.error)throw Error("CONTACT_LOOKUP_FAILED");
  if(!user.data?.authUserId||!user.data.email)return requesting?reply({message:generic}):invalid();
  const [flow,managed,native]=await Promise.all([db.from("JoblyManagedActivation").select("state,authUserId").eq("userId",user.data.id).maybeSingle(),db.from("AdminManagedAccount").select("status").eq("userId",user.data.id).maybeSingle(),db.auth.admin.getUserById(user.data.authUserId)]);
  if(flow.error||managed.error||native.error)throw Error("CONTACT_LOOKUP_FAILED");
  const owner=native.data.user;
  if(flow.data?.state!=="ACTIVE"||flow.data.authUserId!==user.data.authUserId||!["INVITED","ACTIVE"].includes(managed.data?.status)||!owner||owner.app_metadata?.jobly_managed_v2!==true||owner.app_metadata?.jobly_activation_pending!==true||owner.email?.toLowerCase()!==user.data.email.toLowerCase())return requesting?reply({message:generic}):invalid();
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(!url||!key)throw Error("CONTACT_PROVIDER_UNAVAILABLE");
  const provider=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  if(requesting){
   const sent=await provider.auth.signInWithOtp({email:owner.email!,options:{shouldCreateUser:false}});
   if(sent.error) console.warn("JOBLY_CONTACT_DELIVERY_UNCONFIRMED");
   return reply({message:generic});
  }
  if(!isProviderEmailOtp(body.code))return invalid();
  const verified=await provider.auth.verifyOtp({email:owner.email!,token:body.code,type:"email"});
  if(verified.error||verified.data.user?.id!==owner.id||!verified.data.user.email_confirmed_at||!verified.data.session){
   if(verified.data.session)await provider.auth.signOut({scope:"local"});
   return invalid();
  }
  const logout=await provider.auth.signOut({scope:"local"});
  if(logout.error)return reply({message:"Demandez un nouveau code pour terminer."},409);
  const updated=await db.from("AdminManagedAccount").update({status:"ACTIVE",updatedAt:new Date().toISOString()}).eq("userId",user.data.id).in("status",["INVITED","ACTIVE"]).select("id").maybeSingle();
  if(updated.error||!updated.data)return reply({message:"Compte indisponible. Contactez l’assistance."},409);
  const opened=await db.auth.admin.updateUserById(owner.id,{app_metadata:{...owner.app_metadata,jobly_activation_pending:false}});
  if(opened.error||opened.data.user?.id!==owner.id)return reply({message:"Demandez un nouveau code pour terminer."},409);
  return reply({activated:true});
 }catch{return reply({message:"Vérification momentanément indisponible."},503);}
}
