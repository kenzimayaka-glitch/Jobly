import {NextRequest,NextResponse} from "next/server";
import {randomUUID} from "node:crypto";
import {adminClient,ensureUser,getAuthUser} from "@/lib/server-auth";
import {enforceApiRateLimit} from "@/lib/server-security";
import {MANAGED_ACTIVATION_ENABLED,ACTIVATION_CODE_TTL,ACTIVATION_INVITE_TTL,ACTIVATION_MAX_ATTEMPTS} from "@/lib/managed-activation-policy";
import {activationDigest,activationNonce,newActivationCode} from "@/lib/server-managed-activation";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(data:Record<string,unknown>,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:NextRequest,context:{params:Promise<{id:string}>}){
 if(!MANAGED_ACTIVATION_ENABLED)return reply({message:"Activation indisponible."},503);
 if(request.headers.get("origin")!==request.nextUrl.origin)return reply({message:"Requête non autorisée."},403);
 try {
  const auth=await getAuthUser(request);
  if(!auth)return reply({message:"Session requise."},401);
  const db=adminClient();
  const admin=await ensureUser(db,auth);
  if(String(admin.role).toUpperCase()!=="ADMIN")return reply({message:"Espace ADMIN requis."},403);
  const identity=await db.from("AdminIdentity").select("active").eq("authUserId",auth.id).eq("ownerUserId",admin.id).maybeSingle();
  if(identity.error||!identity.data?.active)return reply({message:"Identité ADMIN inactive."},403);
  const {id}=await context.params;
  const managed=await db.from("AdminManagedAccount").select("userId,status").eq("id",id).eq("ownerAdminUserId",admin.id).maybeSingle();
  if(managed.error)throw new Error("MANAGED_LOOKUP_FAILED");
  if(!managed.data||managed.data.status!=="INVITED")return reply({message:"Compte non disponible pour renouvellement."},404);
  const limited=await enforceApiRateLimit(request,db,{scope:"managed-activation-renew",identity:managed.data.userId,accountWindows:[{limit:2,windowSeconds:600},{limit:5,windowSeconds:86400}],ipWindows:[{limit:30,windowSeconds:600}],requireIp:true});
  if(limited)return limited;
  const {data:row,error}=await db.from("JoblyManagedActivation").select("*").eq("userId",managed.data.userId).maybeSingle();
  if(error)throw new Error("ACTIVATION_LOOKUP_FAILED");
  if(!row||!["PENDING","VERIFIED"].includes(row.state))return reply({message:"Ce compte nécessite une vérification manuelle."},409);
  const now=Date.now(),invitationExpired=Date.parse(row.inviteExpiresAt)<=now;
  if(row.state==="VERIFIED"&&Date.parse(row.grantExpiresAt)>now)return reply({message:"Configuration en cours. Réessayez après son expiration."},409);
  if(row.attempts>=ACTIVATION_MAX_ATTEMPTS&&!invitationExpired)return reply({message:"Limite de tentatives atteinte. Vérification par le support nécessaire."},409);
  const native=await db.auth.admin.getUserById(row.authUserId);
  if(native.error||native.data.user?.app_metadata?.jobly_activation_pending!==true)return reply({message:"Compte non disponible."},409);
  const code=newActivationCode(),nonce=activationNonce();
  const inviteExpiresAt=invitationExpired?new Date(now+ACTIVATION_INVITE_TTL*1000).toISOString():row.inviteExpiresAt;
  const codeExpiresAt=new Date(Math.min(now+ACTIVATION_CODE_TTL*1000,Date.parse(inviteExpiresAt))).toISOString();
  const changed=await db.from("JoblyManagedActivation").update({nonce,codeDigest:activationDigest("code",nonce,code),codeExpiresAt,inviteExpiresAt,attempts:invitationExpired?0:row.attempts,state:"PENDING",grantDigest:null,grantExpiresAt:null}).eq("userId",row.userId).eq("nonce",row.nonce).eq("state",row.state).eq("attempts",row.attempts).select("userId").maybeSingle();
  if(changed.error||!changed.data)return reply({message:"État modifié. Réessayez."},409);
  const audit=await db.from("AuditLog").insert({id:randomUUID(),userId:admin.id,action:"ADMIN_ACCOUNT_ACTIVATION_RENEWED",entityType:"User",entityId:row.userId,metadata:{invitationRenewed:invitationExpired}});
  if(audit.error)return reply({message:"Renouvellement enregistré mais journal non confirmé. Contactez l’assistance."},503);
  return reply({activation:{identifier:row.initialIdentifier,code,codeExpiresAt},message:"Nouveau code créé. Remettez-le en privé au titulaire vérifié."});
 }catch{return reply({message:"Renouvellement indisponible."},503);}
}
