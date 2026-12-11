import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const home = read("app/page.tsx");
const auth = read("lib/auth.ts");
const loginRoute = read("app/api/auth/username/login/route.ts");
const completeSignup = read("app/api/auth/complete-signup/route.ts");
const googleCallback = read("app/auth/callback/page.tsx");
const identityStatus = read("app/api/auth/identity-status/route.ts");
const onboarding = read("app/onboarding/page.tsx");

test("existing username/password authentication is not blocked by new-password strength rules", () => {
  const loginImplementation = auth.slice(auth.indexOf("export async function loginWithUsernamePassword"), auth.indexOf("export async function completeSignupProfile"));
  assert.doesNotMatch(loginImplementation, /validatePassword/);
  const loginHandler = home.slice(home.indexOf("  async function login(input?:"), home.indexOf("  // Android opts in explicitly"));
  assert.ok(loginHandler.length > 0);
  assert.match(loginHandler, /const secret = input\?\.secret \?\? password/);
  assert.match(loginHandler, /if \(!secret\) return report/);
  assert.match(loginHandler, /await loginWithUsernamePassword\(id, secret\)/);
  assert.doesNotMatch(loginHandler, /validatePassword|passwordStrength|secret\.length/);
  assert.ok(loginHandler.indexOf("if (!secret)") < loginHandler.indexOf("await loginWithUsernamePassword"));
});

test("username login errors are visible on the login screen exactly once", () => {
  const loginScreen = home.slice(home.indexOf('{isEntry && ('), home.indexOf('{screen === "signup" && ('));
  assert.match(home, /const isEntry = screen === "welcome" \|\| screen === "login"/);
  assert.equal((home.match(/<form className="jobly-login-form"/g) || []).length, 1);
  assert.match(loginScreen, /role="alert"/);
  assert.match(loginScreen, /aria-live="assertive"/);
  assert.equal((loginScreen.match(/aria-live="assertive"/g) || []).length, 1);
  const recovery = home.slice(home.indexOf('{screen === "forgot" && ('), home.indexOf('{screen === "reset-sent" && ('));
  const returnButtons = recovery.split("\n").filter((line) => line.includes("<button type=\"button\" disabled={busy} onClick={() => { setMessage(\"\"); goTo(\"login\"); }}") && line.trimEnd().endsWith(">← {translations[displayLanguage].backLogin}</button>"));
  assert.equal(returnButtons.length, 1, "Recovery must expose one guarded, translated, non-submit return button.");
  assert.match(home, /backLogin: "Retour à la connexion"/);
  assert.match(home, /backLogin: "Back to sign in"/);
  assert.match(home,/const \{displayLanguage,setDisplayLanguage\}=useI18n\(\)/);
  assert.match(home,/CORE_LANGUAGES\.map/);
  const added=read("lib/i18n/entryLanguages.ts");
  const packs=JSON.parse(added.slice(added.indexOf("export const ENTRY_PACKS=")+"export const ENTRY_PACKS=".length,added.indexOf(" as const;")));
  for(const l of ["ar","pt","es","sw"])assert.ok(typeof packs[l]?.backLogin==="string"&&packs[l].backLogin.trim(),l);
});

test("Google OAuth asks the user to choose an account", () => {
  assert.match(auth, /queryParams:\s*\{\s*prompt:\s*"select_account"\s*\}/);
});

test("Google callback gates incomplete internal identities through onboarding", () => {
  assert.match(googleCallback, /\/api\/auth\/identity-status/);
  assert.match(googleCallback, /\/onboarding\?source=google/);
  assert.match(identityStatus, /needsSetup:\s*!hasUsername/);
  assert.match(onboarding, /googleSetup/);
  assert.match(onboarding, /Finaliser mon compte/);
});

test("legacy account linking and display-name recovery happen only after password verification", () => {
  const signInIndex = loginRoute.indexOf("signInWithPassword");
  const linkIndex = loginRoute.indexOf("const updates:");
  assert.ok(signInIndex >= 0 && linkIndex > signInIndex);
  assert.match(loginRoute, /\.is\("authUserId", null\)/);
  assert.match(loginRoute, /\.ilike\("displayName", pattern\)\s*\.is\("username", null\)/);
  assert.match(loginRoute, /account_link_conflict/);
});

test("signup does not reject the account's own existing username row", () => {
  assert.ok(completeSignup.indexOf("const { data: existing") < completeSignup.indexOf("const { data: conflict"));
  assert.match(completeSignup, /conflict\.id !== existing\?\.id/);
});

test("Google profile details are requested when Google metadata is incomplete", () => {
  assert.match(onboarding, /Téléphone/);
  assert.match(onboarding, /Pays \(code ISO\)/);
  assert.match(onboarding, /Choisis un username de 1 à 40 caractères/);
  assert.match(onboarding, /draft\.firstName/);
  assert.match(onboarding, /draft\.lastName/);
});

test("authentication screens share the responsive Jobly experience shell", () => {
  const shell = read("components/AuthExperienceShell.tsx");
  for (const screen of ["login", "signup", "signup-otp", "signup-password", "forgot", "reset-sent"]) {
    assert.match(home, new RegExp('screen === "' + screen + '"'));
  }
  assert.equal((home.match(/<AuthExperienceShell/g) || []).length, 6);
  assert.match(shell, /min-h-\[100dvh\]/);
  assert.match(shell, /lg:grid-cols-/);
  assert.match(shell, /overflow-hidden/);
  assert.match(home, /autoComplete="one-time-code"/);
  assert.match(home, /aria-live="assertive"/);
});

test("Google identity completion uses the same responsive, stepped authentication shell", () => {
  assert.match(onboarding, /AuthExperienceShell/);
  assert.match(onboarding, /step=\{3\}/);
  assert.match(onboarding, /Finalise ton identité/);
});

test("Identity V2 recovery never trusts a pre-existing ordinary session", () => {
  const recovery = read("app/auth/reset-password/page.tsx");
  assert.match(recovery, /event === "PASSWORD_RECOVERY"/);
  assert.match(recovery, /tokenHash && type === "recovery"/);
  assert.doesNotMatch(recovery, /\.auth\.getSession\(/);
  assert.match(recovery, /scope: "global"/);
});
test("Identity V2 code recovery is fail-closed and uses recovery-only provider proof", () => {
  const route = read("app/api/auth/recovery/route.ts");
  const ledger = read("lib/server-recovery.ts");
  const policy = read("lib/recovery-policy.ts");
  assert.match(route, /NEXT_PUBLIC_JOBLY_RECOVERY_CODE_ENABLED !== "true"/);
  assert.match(route, /httpOnly: true/);
  assert.match(route, /type: "recovery"/);
  assert.match(route, /data\.user\?\.id !== proof\.userId/);
  assert.match(route, /consumeRecoveryProof\(db, grant\)/);
  assert.match(route, /assertPasswordNotPwned\(body\.password\)/);
  assert.match(ledger, /error\.code === "23505"/);
  assert.match(ledger, /aes-256-gcm/);
  assert.match(policy, /RECOVERY_MAX_ATTEMPTS = 5/);
  assert.match(policy, /RECOVERY_CODE_TTL_SECONDS = 600/);
  assert.match(policy, /RECOVERY_GRANT_TTL_SECONDS = 300/);
  assert.match(policy, /\[\.\.\.password\]\.length < 8/);
});

test("managed activation keeps temporary code distinct and setup limited",()=>{
 const route=read("app/api/auth/activation/route.ts");
 const admin=read("app/api/admin/accounts/route.ts");
 const policy=read("lib/managed-activation-policy.ts");
 const renewal=read("app/api/admin/accounts/[id]/activation/route.ts");
 assert.match(policy,/ACTIVATION_CODE_TTL=600/);
 assert.match(policy,/ACTIVATION_GRANT_TTL=300/);
 assert.match(policy,/ACTIVATION_MAX_ATTEMPTS=5/);
 assert.match(admin,/jobly_activation_pending:true/);
 assert.match(admin,/ban_duration:"876000h"/);
 assert.match(route,/validateIdentitySetup\(body\)/);
 assert.match(route,/httpOnly:true/);
 assert.match(route,/state:"COMMITTING"/);
 assert.match(route,/assertPasswordNotPwned\(body.password\)/);
 assert.match(renewal,/eq\("ownerAdminUserId",admin.id\)/);
 assert.match(renewal,/attempts:invitationExpired\?0:row.attempts/);
 assert.doesNotMatch(route,/access_token|refresh_token/);
});

test("managed activation separates verified contact and live rights",()=>{
 const contact=read("app/api/auth/activation/contact/route.ts");
 assert.match(contact,/shouldCreateUser:false/);
 assert.match(contact,/verified.data.user\?\.id!==owner.id/);
 assert.doesNotMatch(contact,/access_token|refresh_token/);
 assert.match(read("lib/managed-access-guard.ts"),/account.data\?\.status==="ACTIVE"/);
 assert.match(loginRoute,/alias.data\?\.retiredAt/);
 assert.match(read("app/institution/login/page.tsx"),/\/api\/institution\/overview/);
});
