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
    const verified=hash?await provider.auth.verifyOtp({type:"email",token_hash:hash}):await provider.auth.verifyOtp({type:"email",email,token:body.code});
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
      if(current.error || current.data?.username)return reply(409);
      // Never change an existing identity's password from the signup screen.
      const created=Date.parse(user.created_at);
      if(!Number.isFinite(created) || Date.now()-created>600000 || Date.now()<created)return reply(409);
      const metadata:Record<string,string>={};
      if(ref && !user.user_metadata?.jobly_referral){
        const partner=await db.from("Partner").select("id,userId").eq("referralCode",ref).maybeSingle();
        if(partner.error || !partner.data || partner.data.userId===current.data?.id)return reply(422);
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
