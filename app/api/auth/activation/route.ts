import {NextRequest,NextResponse} from "next/server";
import {adminClient} from "@/lib/server-auth";
import {enforceApiRateLimit} from "@/lib/server-security";
import {assertPasswordNotPwned} from "@/lib/pwnedPasswords";
import {canonicalJoblyIdentifier,validateIdentitySetup} from "@/lib/identity-v2";
import {MANAGED_ACTIVATION_ENABLED,ACTIVATION_GRANT_TTL,ACTIVATION_MAX_ATTEMPTS,isActivationCode} from "@/lib/managed-activation-policy";
import {activationDigest,activationGrant,matchesDigest} from "@/lib/server-managed-activation";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const COOKIE="jobly_activation_v2";
const cookieOptions={httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict" as const,path:"/api/auth/activation"};
const reply=(body:Record<string,unknown>,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const invalid=()=>reply({message:"Identifiant ou code incorrect, expiré ou indisponible."},400);
const clear=(res:NextResponse)=>{res.cookies.set(COOKIE,"",{...cookieOptions,maxAge:0});return res;};
function safeRequest(req:NextRequest){return req.headers.get("origin")===req.nextUrl.origin&&Boolean(req.headers.get("content-type")?.startsWith("application/json"));}
export async function POST(req:NextRequest){
 if(!MANAGED_ACTIVATION_ENABLED) return reply({message:"Activation indisponible."},503);
 if(!safeRequest(req)) return reply({message:"Requête non autorisée."},403);
 try {
  const body=await req.json();
  const identifier=canonicalJoblyIdentifier(body.identifier);
  if(!identifier||!isActivationCode(body.code)) return invalid();
  const db=adminClient();
  const limited=await enforceApiRateLimit(req,db,{scope:"managed-activation-verify",identity:identifier,accountWindows:[{limit:5,windowSeconds:600},{limit:15,windowSeconds:86400}],ipWindows:[{limit:30,windowSeconds:600}],requireIp:true});
  if(limited) return limited;
  const {data:row,error}=await db.from("JoblyManagedActivation").select("*").eq("initialIdentifier",identifier).maybeSingle();
  if(error) throw new Error("ACTIVATION_LOOKUP_FAILED");
  if(!row||row.state!=="PENDING"||row.attempts>=ACTIVATION_MAX_ATTEMPTS||Date.parse(row.codeExpiresAt)<=Date.now()||Date.parse(row.inviteExpiresAt)<=Date.now()) return invalid();
  // CAS reserves exactly one attempt. A concurrent loser must retry; no unlimited guesses.
  const reserved=await db.from("JoblyManagedActivation").update({attempts:row.attempts+1}).eq("userId",row.userId).eq("nonce",row.nonce).eq("state","PENDING").eq("attempts",row.attempts).gt("codeExpiresAt",new Date().toISOString()).gt("inviteExpiresAt",new Date().toISOString()).select("userId").maybeSingle();
  if(reserved.error) throw new Error("ACTIVATION_ATTEMPT_FAILED");
  if(!reserved.data||!matchesDigest(row.codeDigest,activationDigest("code",row.nonce,body.code))) return invalid();
  const token=activationGrant();
  const expiresAt=new Date(Math.min(Date.now()+ACTIVATION_GRANT_TTL*1000,Date.parse(row.inviteExpiresAt))).toISOString();
  const consumed=await db.from("JoblyManagedActivation").update({state:"VERIFIED",grantDigest:activationDigest("grant",row.nonce,token),grantExpiresAt:expiresAt,codeDigest:""}).eq("userId",row.userId).eq("nonce",row.nonce).eq("state","PENDING").gt("codeExpiresAt",new Date().toISOString()).gt("inviteExpiresAt",new Date().toISOString()).select("userId").maybeSingle();
  if(consumed.error) throw new Error("ACTIVATION_CONSUME_FAILED");
  if(!consumed.data) return invalid();
  const res=reply({identifier:row.initialIdentifier,verified:true});
  res.cookies.set(COOKIE,row.userId+"."+token,{...cookieOptions,maxAge:ACTIVATION_GRANT_TTL});
  return res;
 } catch{return reply({message:"Activation momentanément indisponible."},503);}
}
export async function PUT(req:NextRequest){
 if(!MANAGED_ACTIVATION_ENABLED) return reply({message:"Activation indisponible."},503);
 if(!safeRequest(req)) return reply({message:"Requête non autorisée."},403);
 try {
  const raw=req.cookies.get(COOKIE)?.value||"";
  const [userId,token,...extra]=raw.split(".");
  if(extra.length||!userId||!token||!/^[-a-f0-9]{36}$/i.test(userId)||!/^[a-f0-9]{64}$/.test(token)) return clear(reply({message:"Autorisation expirée."},401));
  const db=adminClient();
  const limited=await enforceApiRateLimit(req,db,{scope:"managed-activation-setup",identity:userId,accountWindows:[{limit:8,windowSeconds:600}],ipWindows:[{limit:30,windowSeconds:600}],requireIp:true});
  if(limited)return limited;
  const body=await req.json();
  const validated=validateIdentitySetup(body);
  if(!validated.ok)return reply({message:validated.error==="PASSWORD_MISMATCH"?"Les mots de passe ne correspondent pas.":"Vérifiez votre identifiant et votre mot de passe."},400);
  const {data:row,error}=await db.from("JoblyManagedActivation").select("*").eq("userId",userId).maybeSingle();
  if(error)throw new Error("ACTIVATION_LOOKUP_FAILED");
  if(!row||row.state!=="VERIFIED"||Date.parse(row.grantExpiresAt)<=Date.now()||Date.parse(row.inviteExpiresAt)<=Date.now()||!matchesDigest(row.grantDigest||"",activationDigest("grant",row.nonce,token)))return clear(reply({message:"Autorisation expirée."},401));
  const managed=await db.from("AdminManagedAccount").select("status").eq("userId",userId).maybeSingle();
  if(managed.error||managed.data?.status!=="INVITED")return clear(reply({message:"Compte non autorisé."},403));
  const native=await db.auth.admin.getUserById(row.authUserId);
  if(native.error||native.data.user?.app_metadata?.jobly_activation_pending!==true)return clear(reply({message:"Compte non autorisé."},403));
  try{await assertPasswordNotPwned(body.password);}catch(e){return reply({message:e instanceof Error?e.message:"Vérification de sécurité indisponible."},400);}
  // Consume grant before touching Auth. Uncertain outcomes remain blocked,
  // never replay a password change or re-open the grant automatically.
  const locked=await db.from("JoblyManagedActivation").update({state:"COMMITTING",grantDigest:null}).eq("userId",userId).eq("state","VERIFIED").eq("nonce",row.nonce).gt("grantExpiresAt",new Date().toISOString()).gt("inviteExpiresAt",new Date().toISOString()).select("userId").maybeSingle();
  if(locked.error||!locked.data)return clear(reply({message:"Autorisation déjà utilisée."},409));
  const alias=await db.from("User").update({username:validated.identifier,updatedAt:new Date().toISOString()}).eq("id",userId).eq("authUserId",row.authUserId).eq("username",row.initialIdentifier).select("id").maybeSingle();
  if(alias.error?.code==="23505"){
   // Definitive alias conflict: safely restore same grant for a different alias.
   const restored=await db.from("JoblyManagedActivation").update({state:"VERIFIED",grantDigest:row.grantDigest}).eq("userId",userId).eq("state","COMMITTING").eq("nonce",row.nonce).select("userId").maybeSingle();
   if(restored.error||!restored.data)return clear(reply({message:"Activation à vérifier auprès de l’assistance."},409));
   return reply({message:"Cet identifiant est déjà utilisé."},409);
  }
  if(alias.error||!alias.data)return clear(reply({message:"Activation à vérifier auprès de l’assistance."},409));
  // Native user is still banned. No old password or temporary code in PUT.
  const changed=await db.auth.admin.updateUserById(row.authUserId,{password:body.password});
  if(changed.error||changed.data.user?.id!==row.authUserId)return clear(reply({message:"Activation à vérifier auprès de l’assistance."},409));
  const final=await db.from("JoblyManagedActivation").update({state:"ACTIVE",activatedAt:new Date().toISOString(),grantExpiresAt:null}).eq("userId",userId).eq("state","COMMITTING").eq("nonce",row.nonce).select("userId").maybeSingle();
  if(final.error||!final.data)return clear(reply({message:"Activation à vérifier auprès de l’assistance."},409));
  // Unban only after the database recorded completion. Do not falsely confirm email.
  const statusCheck=await db.from("AdminManagedAccount").select("status").eq("userId",userId).maybeSingle();
  if(statusCheck.error||statusCheck.data?.status!=="INVITED")return clear(reply({message:"Compte non autorisé."},403));
  const opened=await db.auth.admin.updateUserById(row.authUserId,{ban_duration:"none",app_metadata:{...native.data.user.app_metadata,jobly_activation_pending:false}});
  if(opened.error||opened.data.user?.id!==row.authUserId)return clear(reply({message:"Configuration enregistrée. L’ouverture du compte doit être vérifiée par l’assistance."},409));
  if(opened.data.user.email_confirmed_at){
    const activated=await db.from("AdminManagedAccount").update({status:"ACTIVE",updatedAt:new Date().toISOString()}).eq("userId",userId).eq("status","INVITED").select("id").maybeSingle();
    if(activated.error||!activated.data)return clear(reply({message:"Configuration enregistrée. L’ouverture du compte doit être vérifiée par l’assistance."},409));
  }
  return clear(reply({activated:true,emailVerificationRequired:!opened.data.user.email_confirmed_at}));
 } catch{return clear(reply({message:"Activation non confirmée. Contactez l’assistance."},503));}
}
