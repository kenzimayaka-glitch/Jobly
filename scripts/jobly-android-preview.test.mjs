import test from "node:test";
import assert from "node:assert/strict";
import {verifyImmersivePreview as verify,ANDROID_QA_BRANCH,E2E_REF,E2E_URL} from "./jobly-immersive-preview-gate.mjs";
const fake=role=>"fixture."+Buffer.from(JSON.stringify({ref:E2E_REF,role})).toString("base64url")+".fixture";
const db="postgresql://postgres."+E2E_REF+":example@qa.pooler.supabase.com:5432/postgres";
const fixture={VERCEL_GIT_COMMIT_REF:ANDROID_QA_BRANCH,VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_SHA:"1".repeat(40),JOBLY_IMMERSIVE_E2E:"1",NEXT_PUBLIC_SUPABASE_URL:E2E_URL,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:fake("anon"),SUPABASE_SERVICE_ROLE_KEY:fake("service_role"),DIRECT_URL:db,DATABASE_URL:db,JOBLY_ANDROID_OFFER_QA:"enabled",NEXT_PUBLIC_JOBLY_ANDROID_OFFER_QA:"enabled"};
test("isolated preview requires matching branch, project, roles and both SQL targets",()=>{
 assert.deepEqual(verify(fixture),{required:true,issues:[]});
 for(const diff of [{VERCEL_ENV:"production"},{VERCEL_GIT_COMMIT_REF:"main"},{NEXT_PUBLIC_SUPABASE_URL:"https://other.invalid"},{DIRECT_URL:""},{DATABASE_URL:""},{JOBLY_ANDROID_OFFER_QA:""},{NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:fake("service_role")},{SUPABASE_SERVICE_ROLE_KEY:fake("anon")},{GEMINI_API_KEY:"active"},{RESEND_API_KEY:"active"},{JOBLY_IMMERSIVE_E2E:""}]){
   assert.ok(verify({...fixture,...diff}).issues.length>0);
 }
 assert.deepEqual(verify({VERCEL_GIT_COMMIT_REF:"main"}),{required:false,issues:[]});
});
