import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {managedAccessAllowed,managedSessionAllowed} from "../lib/managed-access-guard.ts";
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

test("managed API session requires native live RPC and verified session ID",async()=>{
 const user={id:"synthetic",email_confirmed_at:"2026-01-01",app_metadata:{jobly_managed_v2:true}};
 const session="00000000-0000-4000-8000-000000000002";
 const token="test."+Buffer.from(JSON.stringify({session_id:session})).toString("base64url")+".test";
 const client=db("ACTIVE","ACTIVE");
 let calls=0;
 client.rpc=async(name,args)=>{calls++;assert.equal(name,"jobly_managed_session_allowed");assert.equal(args.p_session_id,session);return {data:true,error:null};};
 assert.equal(await managedSessionAllowed(client,user,token),true);
 assert.equal(await managedSessionAllowed(client,user,"invalid"),false);
 assert.equal(calls,1);
 client.rpc=async()=>({data:false,error:null});
 assert.equal(await managedSessionAllowed(client,user,token),false);
 assert.equal(await managedSessionAllowed(client,{...user,app_metadata:{}},token),true);
});
test("Mobility and OAuth use shared identity gate",()=>{
 assert.match(read("lib/mobilityServer.ts"),/return getAuthUser\(request\)/);
 assert.match(read("app/auth/callback/page.tsx"),/jobly_managed_v2/);
 assert.match(read("lib/server-auth.ts"),/managedSessionAllowed\(adminClient\(\),data.user,token\)/);
});

import {selectInstitutionScope} from "../lib/institution-scope.ts";
test("institution selection refuses unknown or inactive membership",()=>{
 const rows=[{id:"a",name:"A",active:true,city:null,type:null},{id:"b",name:"B",active:false,city:null,type:null}];
 assert.equal(selectInstitutionScope(rows,null).institution.id,"a");
 assert.equal(selectInstitutionScope(rows,"a").institution.id,"a");
 assert.equal(selectInstitutionScope(rows,"b"),null);
 assert.equal(selectInstitutionScope(rows,"other"),null);
 assert.equal(selectInstitutionScope([],null),null);
});
test("native institution overview verifies common identity and uses actual scoped data",()=>{
 const route=read("app/api/institution/overview/route.ts");
 assert.match(route,/getAuthUser\(request\)/);
 assert.match(route,/getUserMobilityInstitutionIds\(db,actor.data.id\)/);
 assert.match(route,/selectInstitutionScope\(allowed.data/);
 assert.match(route,/\.eq\("institutionId",institutionId\)/);
 assert.match(route,/unavailable:/);
 assert.doesNotMatch(route,/from\("Institution(?:Access|Session|Project|Report|KpiTarget|Partnership)"\)/);
 assert.match(read("lib/institution-auth.ts"),/if\(JOBLY_IDENTITY_V2\|\|MANAGED_ACTIVATION_ENABLED\)return null/);
 assert.match(read("public/sw.js"),/request.headers.has\("Authorization"\)/);
 assert.match(read("public/sw.js"),/url.searchParams.has\("token_hash"\)/);
});
