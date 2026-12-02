import assert from "node:assert/strict";
import {createClient} from "@supabase/supabase-js";
const ref="ofqqrryamslxoqkklraw",url="https://"+ref+".supabase.co";
assert.equal(process.env.E2E_PROJECT_REF,ref);assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,url);
const key=process.env.SUPABASE_SECRET_KEY||"";
if(key.startsWith("eyJ")){const p=JSON.parse(Buffer.from(key.split(".")[1],"base64url"));assert.equal(p.ref,ref);assert.equal(p.role,"service_role");}else assert.ok(key.startsWith("sb_secret_"));
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const checks=await Promise.all([
 ...[["AdminIdentity","id"],["AdminWorkspace","id"],["AdminManagedAccount","id"],["AdminSupportTicket","id"],["AdminSupportTicketMessage","id"],["AdminCommunityReport","id"],["JoblyAnalyticsDailySnapshot","id"],["JoblyAnalyticsEvent","id"],["JoblyAnalyticsGoal","id"],["JoblyAnalyticsReport","id"],["JoblyAnalyticsDecision","id"],["JoblyAnalyticsAlert","id"],["Event","mediaStoragePath"],["JiaConversation","id"],["JiaConversationMessage","id"],["Application","sourceRecruiterUserId"],["MobilityPass","mobilityRequestId,passCode,passUsages"],["MobilityPassUse","assignmentId,mobilityRequestId,providerId"],["MobilityRepaymentPlan","allocationId,totalAmount,installmentCount,installmentAmount"]].map(async([table,columns])=>{const q=await db.from(table).select(columns).limit(0);return {name:table+":"+columns,pass:!q.error,code:q.error?.code??null};}),
 ...["talent-cvs","recruitment-listings","jobly-events","mobility-documents","jobly-payment-proofs"].map(async name=>{const q=await db.storage.getBucket(name);return {name:"private bucket "+name,pass:!q.error&&q.data?.public===false};})
]);
// No state-changing call: invalid transition is rejected before SQL writes, and refund sentinel is confirmed absent.
const sentinel="jobly-preflight-no-payment-00000000";
const absent=await db.from("Payment").select("id").eq("id",sentinel).maybeSingle();
if(absent.error||absent.data)throw new Error("Refund sentinel not safe");
const refund=await db.rpc("jobly_record_refund",{p_payment_id:sentinel});
checks.push({name:"refund RPC installed and absent payment rejected",pass:refund.error?.code==="P0002",code:refund.error?.code??null});
const transition=await db.rpc("mobility_transition_assignment",{p_assignment_id:"00000000-0000-0000-0000-000000000000",p_actor_user_id:"jobly-preflight-absent",p_next_status:"INVALID"});
checks.push({name:"atomic assignment RPC installed and invalid transition rejected",pass:transition.error?.message==="MOBILITY_ASSIGNMENT_INVALID",code:transition.error?.code??null});
console.log(JSON.stringify({scope:"E2E schema read-only; not a PROD certification",checks},null,2));if(checks.some(x=>!x.pass))process.exitCode=1;
