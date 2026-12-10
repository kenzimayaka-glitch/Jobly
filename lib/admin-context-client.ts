import {getSupabaseClient} from "@/lib/supabase";

async function sessionFor(owner?:string){
  const {data}=await getSupabaseClient().auth.getSession();
  const session=data.session;
  return session&&(!owner||session.user.id===owner)?session:null;
}
/** Presentation capability only; server is the authority. Never returns a credential. */
export async function canOpenAdmin(owner?:string):Promise<boolean>{
  const session=await sessionFor(owner);
  if(!session)return false;
  const response=await fetch("/api/me",{headers:{Authorization:"Bearer "+session.access_token},cache:"no-store"});
  const body=await response.json().catch(()=>({}));
  return response.ok&&body.capabilities?.canSwitchAdmin===true&&Boolean(await sessionFor(session.user.id));
}
export async function openAdminContext(owner?:string):Promise<boolean>{
  const session=await sessionFor(owner);
  if(!session)return false;
  const response=await fetch("/api/admin/context",{method:"POST",headers:{Authorization:"Bearer "+session.access_token,"Content-Type":"application/json"},body:JSON.stringify({mode:"ADMIN"})});
  return response.ok&&Boolean(await sessionFor(session.user.id));
}
