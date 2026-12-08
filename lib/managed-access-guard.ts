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
