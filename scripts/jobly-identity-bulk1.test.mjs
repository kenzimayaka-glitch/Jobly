import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {managedAccessAllowed} from "../lib/managed-access-guard.ts";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
function db(state,status,fail=false){
 return {from(table){return {select(){return this},eq(){return this},async maybeSingle(){return {error:fail?{message:"fixture failure"}:null,data:table==="JoblyManagedActivation"?{state,userId:"synthetic"}:{status}}}}}};
}
test("managed permissions fail closed; legacy paths remain unchanged",async()=>{
 const base={id:"synthetic",email_confirmed_at:"2026-01-01",app_metadata:{jobly_managed_v2:true}};
 assert.equal(await managedAccessAllowed(db("ACTIVE","ACTIVE"),base),true);
 for(const [state,status] of [["PENDING","ACTIVE"],["COMMITTING","ACTIVE"],["ACTIVE","SUSPENDED"],["ACTIVE","INVITED"]])assert.equal(await managedAccessAllowed(db(state,status),base),false);
 assert.equal(await managedAccessAllowed(db("ACTIVE","ACTIVE",true),base),false);
 assert.equal(await managedAccessAllowed(db("ACTIVE","ACTIVE"),{...base,email_confirmed_at:null}),false);
 assert.equal(await managedAccessAllowed(db("ACTIVE","ACTIVE"),{...base,app_metadata:{jobly_activation_pending:true}}),false);
 assert.equal(await managedAccessAllowed({from(){throw Error("legacy must not query new tables")}}, {...base,app_metadata:{}}),true);
});
test("role contracts retain owner, active identity, and institution membership",()=>{
 const accounts=read("app/api/admin/accounts/route.ts"),context=read("app/api/admin/context/route.ts"),workspaces=read("app/api/admin/workspaces/route.ts");
 assert.match(accounts,/ACCOUNT_TYPES = new Set\(\["TALENT", "RECRUITER", "PARTNER"\]\)/);
 for(const source of [accounts,context,workspaces]){assert.match(source,/getAuthUser\(request\)/);assert.match(source,/\.eq\("authUserId", auth.id\)/);assert.match(source,/\.eq\("ownerUserId", user.id\)/);assert.match(source,/active/);}
 assert.match(workspaces,/SUPPORT/);assert.match(workspaces,/FINANCE/);assert.match(workspaces,/MODERATOR/);assert.match(workspaces,/ANALYST/);
 assert.match(read("lib/mobilityAccess.ts"),/INSTITUTION_ADMIN/);
 assert.match(read("app/partner/login/page.tsx"),/\/api\/mobility\/partner\/me/);
 assert.match(read("app/api/auth/username/login/route.ts"),/managedAccessAllowed\(supabaseAdmin,data.user\)/);
});
test("no production target or native credentials in flag-on UI test workflow",()=>{
 const wf=read(".github/workflows/jobly-identity-v2-ui.yml");
 assert.doesNotMatch(wf,/secrets\.|mpoyaegtwtmhookdzqdy|ofqqrryamslxoqkklraw/);
 assert.match(wf,/NEXT_PUBLIC_JOBLY_MANAGED_ACTIVATION_ENABLED: "true"/);
 assert.match(wf,/NEXT_PUBLIC_JOBLY_RECOVERY_CODE_ENABLED: "true"/);
});
