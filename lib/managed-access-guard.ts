import type {SupabaseClient,User} from "@supabase/supabase-js";
export async function managedAccessAllowed(db:SupabaseClient,user:User):Promise<boolean>{
 if(user.app_metadata?.jobly_activation_pending===true)return false;
 if(user.app_metadata?.jobly_managed_v2!==true)return true;
 if(!user.email_confirmed_at)return false;
 const flow=await db.from("JoblyManagedActivation").select("userId,state").eq("authUserId",user.id).maybeSingle();
 if(flow.error||flow.data?.state!=="ACTIVE")return false;
 const account=await db.from("AdminManagedAccount").select("status").eq("userId",flow.data.userId).maybeSingle();
 return !account.error&&account.data?.status==="ACTIVE";
}

export function verifiedTokenSessionId(token:string):string|null {
 try {
  const claims=JSON.parse(Buffer.from(token.split(".")[1],"base64url").toString("utf8"));
  const id=claims.session_id;
  return typeof id==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)?id:null;
 }catch{return null;}
}
// Caller must first verify the token with native Auth. Legacy accounts retain
// the previous path; managed accounts require a live native session.
export async function managedSessionAllowed(db:SupabaseClient,user:User,verifiedToken:string):Promise<boolean>{
 if(!await managedAccessAllowed(db,user))return false;
 if(user.app_metadata?.jobly_managed_v2!==true)return true;
 const sessionId=verifiedTokenSessionId(verifiedToken);
 if(!sessionId)return false;
 const result=await db.rpc("jobly_managed_session_allowed",{p_auth_user_id:user.id,p_session_id:sessionId});
 return !result.error&&result.data===true;
}
