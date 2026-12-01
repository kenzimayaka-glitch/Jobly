// JOBLY-E2E only. Recover the existing Auth lifecycle recipe with disposable
// Auth identities when all three historical fixture passwords are rejected.
// Never reset, modify or delete any pre-existing account.
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { readFile, writeFile, rm } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const ref = "ofqqrryamslxoqkklraw";
const url = "https://" + ref + ".supabase.co";
const reportPath = "artifacts/e2e/auth-session-smoke.json";
const fixturePath = ".e2e-fixtures.json";
const roles = [["talent", "TALENT"], ["recruiter", "RECRUITER"], ["partner", "PARTNER"]];
const previous = JSON.parse(await readFile(reportPath, "utf8"));
if (previous.status === "PASS") process.exit(0);
// Preserve the failure if any issue other than invalid credentials is observed.
if (previous.status !== "FAIL" || previous.checks?.length !== 3 ||
    !roles.every(([,role]) => previous.checks.some(c =>
      c.id === "JOBLY-E2E-AUTH-" + role + "-RUNTIME" &&
      c.status === "FAIL" && /^Invalid login credentials\b/.test(c.detail)))) {
  console.log("E2E_AUTH_RECOVERY_NOT_APPLICABLE");
  process.exit(1);
}
assert.equal(process.env.E2E_PROJECT_REF, ref);
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, url);
const key = process.env.E2E_KEY || "";
if (key.startsWith("eyJ")) {
  const claims = JSON.parse(Buffer.from(key.split(".")[1], "base64url"));
  assert.equal(claims.ref, ref);
  assert.equal(claims.role, "service_role");
} else assert.ok(key.startsWith("sb_secret_"), "Dedicated E2E server key required");
const admin = createClient(url, key, {auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}});
const run = randomUUID();
const created = [];
let candidate = null;
let stage = "preflight";
let cleanupOK = true;
try {
  const { error: adminError } = await admin.auth.admin.listUsers({page:1,perPage:1});
  if (adminError) throw Error("E2E_ADMIN_KEY_NOT_AUTHORIZED");
  // Only generated, unique .test addresses; never call updateUserById.
  stage = "provision";
  const accounts = [];
  for (const [keyName, role] of roles) {
    const email = "jobly-e2e-ci-" + keyName + "-" + run + "@jobly.test";
    const password = "JlyE2E!" + randomBytes(32).toString("base64url") + "aA9!";
    const {data,error} = await admin.auth.admin.createUser({
      email,password,email_confirm:true,
      app_metadata:{e2e_fixture:true,e2e_role:role,e2e_ci_run:run},
    });
    if (error || !data.user?.id) throw Error("E2E_TEMP_AUTH_CREATE_FAILED_"+role);
    created.push({id:data.user.id,email,role});
    assert.equal(data.user.app_metadata?.e2e_ci_run,run);
    accounts.push({key:keyName,role,email,password,authUserId:data.user.id});
  }
  stage = "lifecycle";
  await writeFile(fixturePath,JSON.stringify({environment:"JOBLY-E2E",projectRef:ref,accounts}),{mode:0o600});
  // Child receives only public configuration, never an admin key or original secret.
  const env = { PATH:process.env.PATH, HOME:process.env.HOME,
    E2E_PROJECT_REF:ref,NEXT_PUBLIC_SUPABASE_URL:url,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY };
  const child = spawnSync(process.execPath,["e2e/auth-session-smoke.mjs"],{env,encoding:"utf8",timeout:90000});
  if (child.status !== 0) throw Error("E2E_TEMP_AUTH_LIFECYCLE_FAILED");
  candidate = JSON.parse(await readFile(reportPath,"utf8"));
  assert.equal(candidate.status,"PASS");
  assert.equal(candidate.checks.length,12);
  assert.ok(candidate.checks.every(c=>c.status==="PASS"));
  stage = "cleanup";
} catch {
  // Never print the SDK's errors, passwords, tokens or fixture JSON.
  console.log("E2E_DISPOSABLE_AUTH_FAILED_STAGE="+stage);
} finally {
  await rm(fixturePath,{force:true});
  for (const account of created.reverse()) {
    try {
      const {data,error} = await admin.auth.admin.getUserById(account.id);
      if(error || data.user?.email!==account.email || data.user?.app_metadata?.e2e_ci_run!==run ||
          data.user?.app_metadata?.e2e_role!==account.role || data.user?.app_metadata?.e2e_fixture!==true)
        throw Error("E2E_CLEANUP_OWNERSHIP_NOT_PROVEN");
      const deleted = await admin.auth.admin.deleteUser(account.id,false);
      if(deleted.error) throw Error("E2E_TEMP_AUTH_CLEANUP_FAILED");
      const absent = await admin.auth.admin.getUserById(account.id);
      if(absent.data?.user || !absent.error || absent.error.status!==404) throw Error("E2E_TEMP_AUTH_CLEANUP_UNVERIFIED");
    } catch {cleanupOK=false;}
  }
}
const pass=stage==="cleanup" && cleanupOK && candidate?.status==="PASS" && created.length===3;
const historical={status:"FAIL",reason:"Configured historical fixtures rejected by Supabase Auth; their credentials were not changed.",roles:roles.map(([,role])=>role)};
await writeFile("artifacts/e2e/auth-historical-fixture-status.json",JSON.stringify(historical,null,2)+"\n");
const report = pass ? {...candidate,fixtureSource:"DISPOSABLE_CI_AUTH_ONLY",historicalFixtures:historical,cleanupVerified:true,existingAccountsModified:false}
  : {...previous,status:"FAIL",fixtureSource:"DISPOSABLE_CI_AUTH_ONLY",recoveryStage:stage,cleanupVerified:cleanupOK,existingAccountsModified:false};
await writeFile(reportPath,JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({status:report.status,checks:pass?12:0,fixtureSource:report.fixtureSource,cleanupVerified:cleanupOK,existingAccountsModified:false}));
if(!pass) process.exitCode=1;
