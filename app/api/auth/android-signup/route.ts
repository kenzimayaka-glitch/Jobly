import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {managedAccessAllowed} from "@/lib/managed-access-guard";
import {adminClient} from "@/lib/server-auth";
import {enforceApiRateLimit} from "@/lib/server-security";
import {normalizeRecoveryEmail,isProviderEmailOtp} from "@/lib/recovery-policy";
import {validateIdentityPassword} from "@/lib/identity-v2";
import {assertPasswordNotPwned} from "@/lib/pwnedPasswords";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(status:number,data:Record<string,unknown>={ok:false})=>
  NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});

// Native email signup only. Managed provisioning and password recovery retain their own proof flows.
export async function POST(req:NextRequest){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const production=process.env.VERCEL_ENV==="production";
  const allowed=production
    ? process.env.JOBLY_NATIVE_SIGNUP_ENABLED==="true" && url==="https://mpoyaegtwtmhookdzqdy.supabase.co"
    : url==="https://ofqqrryamslxoqkklraw.supabase.co";
  if(!allowed || !url || !key || process.env.NEXT_PUBLIC_JOBLY_IDENTITY_V2_ENABLED!=="true")return reply(503);
  if(!req.headers.get("content-type")?.startsWith("application/json"))return reply(415);
  try{
    const body=await req.json();
    const email=normalizeRecoveryEmail(body.email);
    if(!email || !["start","confirm"].includes(body.action))return reply(400);
    const db=adminClient();
    const start=body.action==="start";
    const limited=await enforceApiRateLimit(req,db,{scope:start?"native-signup-start":"native-signup-confirm",identity:email,
      accountWindows:[{limit:start?3:5,windowSeconds:600}],ipWindows:[{limit:12,windowSeconds:600}],requireIp:true});
    if(limited)return limited;
    const provider=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    if(start){
      const sent=await provider.auth.signInWithOtp({email,options:{shouldCreateUser:true,emailRedirectTo:(production?"https://jobly-c0651.vercel.app":req.nextUrl.origin)+"/auth/callback"}});
      return sent.error?reply(422):reply(200,{requested:true});
    }
    const hash=body.tokenHash;
    if(hash!==undefined && (typeof hash!=="string" || !/^[a-fA-F0-9]{32,128}$/.test(hash) || body.code!==undefined))return reply(400);
    if((!hash&&!isProviderEmailOtp(body.code))||typeof body.password!=="string"||validateIdentityPassword(body.password)||
        body.privacyAccepted!==true)return reply(400);
    const ref=body.referral;
    if(ref && (typeof ref!=="string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(ref)))return reply(400);
    // A signup verification proves that this is the first email confirmation.
    // An ordinary email sign-in never authorizes setting a password here.
    const verify=(type:"signup"|"email")=>hash
      ? provider.auth.verifyOtp({type,token_hash:hash})
      : provider.auth.verifyOtp({type,email,token:body.code});
    const verificationStarted=Date.now();
    const signup=await verify("signup");
    const resume=signup.error?.code==="otp_expired" && !signup.data.session;
    const verified=resume?await verify("email"):signup;
    const {user,session}=verified.data;
    if(verified.error||!user||!session||user.email?.toLowerCase()!==email||!user.email_confirmed_at){
      if(session)await provider.auth.signOut({scope:"local"});
      return reply(401);
    }
    let keep=false;
    try{
      if(!await managedAccessAllowed(db,user))return reply(403);
      if(user.app_metadata?.jobly_activation_pending || user.app_metadata?.jobly_managed_v2)return reply(403);
      const current=await db.from("User").select("id,username").eq("authUserId",user.id).maybeSingle();
      if(current.error || current.data)return reply(409);
      const shell=await db.from("User").select("id,email,authUserId,role,username,privacyAcceptedAt,aiWelcomeGrantedAt,aiWelcomeCredits").eq("id",user.id).maybeSingle();
      const row=shell.data;
      if(shell.error || (row && (row.id!==user.id || row.email!==email || row.authUserId!==null ||
         row.role!=="TALENT" || row.username!==null || row.privacyAcceptedAt!==null ||
         row.aiWelcomeGrantedAt!==null || row.aiWelcomeCredits!==0)))return reply(409);
      const created=Date.parse(user.created_at);
      const confirmed=Date.parse(user.email_confirmed_at);
      if(!Number.isFinite(created)||!Number.isFinite(confirmed)||created>confirmed||confirmed>Date.now()+5000 ||
         user.is_anonymous || user.phone || user.app_metadata?.provider!=="email" ||
         user.identities?.some(identity=>identity.provider!=="email"))return reply(409);
      if(resume){
        // A lost response after setting the password may leave no Jobly profile.
        // Require that same password as well as the newly verified code.
        const proof=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
        const login=await proof.auth.signInWithPassword({email,password:body.password});
        try{
          if(login.error || !login.data.session || login.data.user?.id!==user.id)return reply(409);
        }finally{
          if(login.data.session)await proof.auth.signOut({scope:"local"});
        }
        keep=true;
        return reply(200,{access_token:session.access_token});
      }
      // Expiry of the one-time challenge is enforced by Auth. The account
      // may predate it by hours. Only a confirmation in this call qualifies.
      if(confirmed<verificationStarted-5000 || user.recovery_sent_at)return reply(409);
      const metadata:Record<string,string>={};
      if(ref && !user.user_metadata?.jobly_referral){
        const partner=await db.from("Partner").select("id,userId").eq("referralCode",ref).maybeSingle();
        if(partner.error || !partner.data || partner.data.userId===(row?.id??user.id))return reply(422);
        // Informational attribution only. Never use editable metadata to authorize a commission.
        metadata.jobly_referral=ref;
      }
      await assertPasswordNotPwned(body.password);
      const updated=await provider.auth.updateUser({password:body.password,data:metadata});
      if(updated.error || updated.data.user?.id!==user.id)return reply(409);
      keep=true;
      return reply(200,{access_token:session.access_token});
    }finally{if(!keep)await provider.auth.signOut({scope:"local"});}
  }catch{return reply(503);}
}
