// One-off recovery of exact synthetic fixtures from aborted hosted run 48556122702.
// No production, no wildcard deletion, no credentials or user data in logs.
import assert from "node:assert/strict";
import {createClient} from "@supabase/supabase-js";
const ref="ofqqrryamslxoqkklraw",url="https://"+ref+".supabase.co",key=process.env.SUPABASE_SECRET_KEY||"";
assert.equal(process.env.E2E_PROJECT_REF,ref);assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,url);
if(key.startsWith("eyJ")){const p=JSON.parse(Buffer.from(key.split(".")[1],"base64url"));assert.equal(p.ref,ref);assert.equal(p.role,"service_role");}else assert.ok(key.startsWith("sb_secret_"));
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const fixtures=[
["b2","TALENT","52ed4d4f-1270-4425-9062-25a2867ed039","8f9a082d-3085-4be8-b2ee-6740c5b38404","94ec3caf-7a0d-4416-9da1-7cd848f3b392"],
["b2","PARTNER","52ed4d4f-1270-4425-9062-25a2867ed039","fa9efa62-949f-46e6-b3af-4a01e1587b5a","457e1b81-4622-4532-9acf-52eaaeed2a36"],
["b3","TALENT","b4466654-1dce-46af-99a1-2777481dd48d","03bd2744-f673-405e-9d1d-e1e22c9b73df","8958883a-bc48-4c14-bac5-220bfbd61fe0"],
["b3","PARTNER","b4466654-1dce-46af-99a1-2777481dd48d","dc0c4a58-b202-49f6-81f9-3b0db33bfc8b","980245e0-deec-4ef3-8e39-42f2ff8002bc"],
["b4","TALENT","576a300b-706a-4689-a564-23fe2a8702a8","0d220de0-3678-499b-97a2-bcf8c5a35c8b","046ed9da-9e94-455d-92fe-b28714c89c7d"]];
const institutions=[
["3928885a-38e0-4d5b-b94c-ca2c30fe16f0","QA institution 576a300b-706a-4689-a564-23fe2a8702a8","c817e965-bca3-4375-b684-11792b5108d2","QA-576a300b-706a-4689-a564-23fe2a8702a8","d6dbcb52-53f5-42f9-b15a-1192f659c9cd"],
["209ab60e-e7e9-49e9-a17a-6d21946034f0","QA foreign institution 576a300b-706a-4689-a564-23fe2a8702a8","d898e607-de7d-4536-9ae7-a0300a6b6226","QA-foreign-576a300b-706a-4689-a564-23fe2a8702a8",null]];
const ok=r=>{assert.ok(!r.error,"Scoped query failed");return r.data;};
const absent=async(table,id)=>assert.equal(ok(await db.from(table).select("id").eq("id",id).maybeSingle()),null);
async function main(){
 for(const [bulk,role,run,authId,userId] of fixtures){
  const a=await db.auth.admin.getUserById(authId),email="jobly-e2e-"+bulk+"-"+role.toLowerCase()+"-"+run+"@jobly.test";
  if(a.error?.status===404){await absent("User",userId);continue;}
  assert.ok(!a.error&&a.data.user?.email===email&&a.data.user?.app_metadata?.e2e_fixture===true&&a.data.user?.app_metadata?.e2e_ci_run===run&&a.data.user?.app_metadata?.e2e_role===role,"Fixture identity mismatch");
  const u=ok(await db.from("User").select("id,authUserId,email").eq("id",userId).maybeSingle());
  if(u)assert.ok(u.authUserId===authId&&u.email===email,"Fixture owner mismatch");
 }
 for(const [id,name,pid,code,mid] of institutions){
  const i=ok(await db.from("Institution").select("id,name").eq("id",id).maybeSingle());
  if(i)assert.equal(i.name,name);
  const p=ok(await db.from("MobilityProgram").select("id,institutionId,code,status").eq("id",pid).maybeSingle());
  if(p)assert.ok(p.institutionId===id&&p.code===code&&p.status==="DRAFT","Unexpected institution fixture");
  if(mid){
   const m=ok(await db.from("InstitutionMember").select("id,institutionId,userId").eq("id",mid).maybeSingle());
   if(m){assert.ok(m.institutionId===id&&m.userId===fixtures[4][4]);ok(await db.from("InstitutionMember").delete().eq("id",mid).eq("institutionId",id).eq("userId",fixtures[4][4]));}
   await absent("InstitutionMember",mid);
  }
  if(p)ok(await db.from("MobilityProgram").delete().eq("id",pid).eq("institutionId",id).eq("code",code).eq("status","DRAFT"));
  if(i)ok(await db.from("Institution").delete().eq("id",id).eq("name",name));
  await absent("MobilityProgram",pid);await absent("Institution",id);
 }
 for(const [bulk,role,run,authId,userId] of fixtures){
  const email="jobly-e2e-"+bulk+"-"+role.toLowerCase()+"-"+run+"@jobly.test";
  const a=await db.auth.admin.getUserById(authId);
  if(a.error?.status===404){await absent("User",userId);continue;}
  assert.ok(!a.error&&a.data.user?.email===email&&a.data.user?.app_metadata?.e2e_ci_run===run);
  const owner=ok(await db.from("User").select("id,authUserId,email").eq("id",userId).maybeSingle());
  if(owner)assert.ok(owner.authUserId===authId&&owner.email===email);
  if(bulk==="b2"){
   const storage=db.storage.from("profile-photos-private"),listed=ok(await storage.list(authId,{limit:100}));
   assert.ok(listed.length<100&&listed.every(x=>/^[0-9a-f-]{36}\.(jpg|png|webp)(\.hero\.png)?$/i.test(x.name)),"Unexpected storage path");
   if(listed.length)ok(await storage.remove(listed.map(x=>authId+"/"+x.name)));
   assert.equal(ok(await storage.list(authId,{limit:100})).length,0);
   const notices=ok(await db.from("Notification").select("id,title").eq("userId",userId));
   assert.ok(notices.every(x=>x.title==="QA "+run),"Unexpected notification");
   for(const n of notices){ok(await db.from("Notification").delete().eq("id",n.id).eq("userId",userId));await absent("Notification",n.id);}
   ok(await db.from("Profile").delete().eq("userId",userId));
   assert.equal(ok(await db.from("Profile").select("id").eq("userId",userId)).length,0);
  }
  if(bulk==="b3"){
   const cs=ok(await db.from("JiaConversation").select("id").eq("userId",userId));
   for(const c of cs){ok(await db.from("JiaConversation").delete().eq("id",c.id).eq("userId",userId));await absent("JiaConversation",c.id);assert.equal(ok(await db.from("JiaConversationMessage").select("id").eq("conversationId",c.id)).length,0);}
  }
  if(owner)ok(await db.from("User").delete().eq("id",userId).eq("authUserId",authId).eq("email",email));
  await absent("User",userId);ok(await db.auth.admin.deleteUser(authId,false));
  const gone=await db.auth.admin.getUserById(authId);assert.equal(gone.error?.status,404);
 }
 console.log("ABORTED_HOSTED_FIXTURES_CLEANUP_OK "+JSON.stringify({identities:fixtures.length,institutions:institutions.length,verified:true}));
}
main().catch(()=>{console.error("ABORTED_HOSTED_FIXTURES_CLEANUP_FAILED (details redacted)");process.exitCode=1;});
