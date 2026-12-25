import test from "node:test";import assert from "node:assert/strict";import {readFileSync,readdirSync} from "node:fs";import {join} from "node:path";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8"),k="apps/android/app/src/main/java/com/jobly/android/";
const inventory=JSON.parse(read("docs/design/native-route-register-20261210.json"));
function walk(p){return readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(p,e.name)):[join(p,e.name)]);}
test("registry exactly covers current source pages and API handlers",()=>{const files=walk("app");assert.deepEqual(inventory.pages.map(x=>x.source).sort(),files.filter(p=>/^app\/(?:.*\/)?page\.tsx$/.test(p)).sort());assert.deepEqual(inventory.apis.map(x=>x.source).sort(),files.filter(p=>/^app\/api\/.*\/route\.ts$/.test(p)).sort());assert.equal(inventory.pages.length,117);assert.equal(inventory.apis.length,226);for(const path of ["/api/events/[id]/registration","/api/mobility/partner/evidence"])assert.equal(inventory.apis.filter(x=>x.route===path).length,1);assert.equal(inventory.apis.filter(x=>x.route==="/api/cron/jobly-notifications/validate").length,1);assert.deepEqual(inventory.pages.filter(p=>p.android==="COMPOSE_CODED_PENDING_QUALIFICATION").map(p=>p.route).sort(),["/decouvrir-jobly","/download","/legal/privacy","/legal/terms","/pass/[code]","/partner/login","/institution/login","/auth/activation","/auth/recovery","/bons-plans/mobility/talent/pass","/partner/profile","/partner/referral","/bons-plans/mobility/talent/programs","/bons-plans/mobility/partner/demandes","/bons-plans/mobility/partner/dossiers","/bons-plans/mobility/partner/trajets","/bons-plans/mobility/partner/validations","/bons-plans/mobility/partner/logements","/bons-plans/mobility/partner/financements","/bons-plans/mobility/partner/rapports"].sort());});
test("public legal content is not silently rewritten",()=>{const native=read(k+"NativePublicPages.kt");for(const path of ["app/legal/privacy/page.tsx","app/legal/terms/page.tsx"]){const source=read(path);const sections=[...source.matchAll(/<section><h2[^>]*>([^<]+)<\/h2><p[^>]*>([^<]+)<\/p><\/section>/g)];assert.equal(sections.length,9);for(const s of sections){assert.ok(native.includes(s[1]));assert.ok(native.includes(s[2]));}assert.ok(native.includes(source.match(/<p[^>]*>(Document produit[^<]+)<\/p>/)[1]));}assert.match(native,/uri\.encodedQuery != null/);assert.match(native,/uri\.encodedFragment != null/);assert.match(read(k+"AlphaNativeShell.kt"),/NativePublicPage\(nativePublicRoute/);});
test("prompt references and seven assets copied, missing invitation not misrepresented",()=>{assert.equal(inventory.assets.length,7);assert.equal(inventory.assets.filter(x=>x.usage==="REFERENCE_ONLY_PHONE_NOT_EMAIL").length,1);assert.ok(read("docs/design/JOBLY-PROMPT-MAITRE-IMMERSIVE-360-20261210.md").includes("PROMPT MAÎTRE"));});
test("five primary destinations preserve restricted roles and emphasize the third",()=>{const nav=read(k+"AlphaNativeNavigation.kt");assert.match(nav,/fun primaryTabs/);assert.match(nav,/take\(5\)/);assert.match(read(k+"AlphaNativeShell.kt"),/tabs.size == 5 && tab == tabs\[2\]/);assert.match(nav,/fun secondaryTabs/);const shell=read(k+"AlphaNativeShell.kt");assert.match(shell,/AlphaRoutes.primaryTabs\(state.role\)/);assert.match(shell,/AlphaSecondaryMenu/);});
test("native KYC visual laboratory uses a single 35s clock and explicit missing invitation",()=>{const hero=read(k+"NativeAuthHero.kt");assert.match(hero,/35000L/);assert.match(hero,/SystemClock.elapsedRealtime/);assert.match(hero,/career_scene_search, null, R.drawable.career_scene_interview/);assert.match(hero,/Lifecycle.State.RESUMED/);assert.doesNotMatch(hero,/access_token|password|WebView/);});

test("native login is explicitly opted into, main frame and exact origin only; existing IAM remains authoritative",()=>{const activity=read(k+"MainActivity.kt"),form=read(k+"NativeLoginScreen.kt"),page=read("app/page.tsx");assert.match(activity,/addWebMessageListener\(view, "joblyNativeLogin", allowedJoblyOrigins/);assert.match(activity,/!isMainFrame \|\| !isTrustedJoblyOrigin\(sourceOrigin\)/);assert.match(activity,/webView.url != channel.url/);assert.match(activity,/channel.reply.postMessage/);assert.match(form,/PasswordVisualTransformation/);assert.match(form,/uri.encodedFragment == null/);assert.match(page,/await loginWithUsernamePassword\(id, secret\)/);assert.match(page,/nativeLoginNonce.current/);assert.match(page,/window.top === window/);assert.match(page,/onClick=\{openNativeLogin\}/);assert.match(read(k+"AlphaNativeShell.kt"),/NativeLoginScreen\(nativeLoginState/);});

test("native recovery uses exact HTTPS endpoint, isolated memory proof and actual server responses",()=>{const s=read(k+"NativeRecoveryScreen.kt");assert.match(s,/origin \+ "\/api\/auth\/recovery"/);assert.match(s,/instanceFollowRedirects = false/);assert.match(s,/jobly_recovery_v2=/);assert.match(s,/body.optBoolean\("verified"\)/);assert.match(s,/body.optBoolean\("changed"\)/);assert.match(s,/revocationConfirmed/);assert.match(s,/gateway.clear\(\)/);assert.doesNotMatch(s,/SharedPreferences|evaluateJavascript|rememberSaveable/);assert.match(read(k+"MainActivity.kt"),/addWebMessageListener\(view, "joblyNativeRecovery", allowedJoblyOrigins/);assert.match(read("app/auth/recovery/page.tsx"),/NEXT_PUBLIC_JOBLY_RECOVERY_CODE_ENABLED/);});

test("native drawer exposes only existing overflow roots and download adapts to already installed APK",()=>{const shell=read(k+"AlphaNativeShell.kt"),pub=read(k+"NativePublicPages.kt");assert.match(shell,/ModalNavigationDrawer/);assert.match(shell,/NavigationDrawerItem/);assert.match(shell,/AlphaRoutes.secondaryTabs\(state.role\)/);assert.match(shell,/drawer.snapTo\(DrawerValue.Closed\)/);assert.match(pub,/route == "\/download"/);assert.match(read("app/download/page.tsx"),/beforeinstallprompt/);});

test("native managed activation preserves grant scope, exact setup and email confirmation",()=>{const s=read(k+"NativeActivationScreen.kt");assert.match(s,/\[0-9\]\{6\}/);assert.match(s,/NativeRecoveryContract.code/);assert.match(s,/SETUP\("\/api\/auth\/activation", "PUT"\)/);assert.match(s,/body.optBoolean\("emailVerificationRequired"\)/);assert.match(s,/body.optBoolean\("activated"\)/);assert.match(s,/instanceFollowRedirects = false/);assert.match(s,/jobly_activation_v2=/);assert.doesNotMatch(s,/oldPassword|SharedPreferences|evaluateJavascript|rememberSaveable/);assert.match(read(k+"MainActivity.kt"),/addWebMessageListener\(view, "joblyNativeActivation", allowedJoblyOrigins/);assert.match(read("app/auth/activation/page.tsx"),/MANAGED_ACTIVATION_ENABLED/);});

test("KYC legal footer reuses real legal content without replacing the current form",()=>{const f=read(k+"NativeKycFooter.kt");assert.match(f,/NativePublicRoutes.documents.getValue/);assert.match(f,/\/legal\/terms/);assert.match(f,/\/legal\/privacy/);assert.match(f,/Calendar.YEAR/);assert.match(f,/AlertDialog/);for(const n of ["NativeLoginScreen.kt","NativeRecoveryScreen.kt","NativeActivationScreen.kt"])assert.match(read(k+n),/NativeKycFooter\(/);});

test("signup OTP reuses existing provider session, verifies matching email and only animates server confirmed state",()=>{const s=read(k+"NativeSignupOtpScreen.kt"),h=read("app/page.tsx");assert.match(s,/NativeRecoveryContract.code/);assert.match(s,/if \(state.verified\)/);assert.match(s,/NativeOtpSuccess/);assert.match(h,/await verifyEmailOtp\(email, data.code!/);assert.match(h,/verified.session.user.email/);assert.match(h,/otpInFlight.current/);assert.doesNotMatch(h,/playDropletSplashSound/);assert.match(read(k+"MainActivity.kt"),/addWebMessageListener\(view, "joblyNativeSignupOtp", allowedJoblyOrigins/);assert.doesNotMatch(s,/rememberSaveable|SharedPreferences|evaluateJavascript/);});

test("first JIA welcome is silent, finite, explicit, localized and does not invoke the prediction widget",()=>{const h=read("app/page.tsx"),w=read("components/jia/JiaFirstWelcome.tsx"),c=read("lib/jia/first-welcome.ts");assert.match(h,/JiaFirstWelcome language=\{displayLanguage\}/);assert.match(h,/onContinue=\{\(\) => window.location.assign\("\/ecosystem"\)\}/);assert.doesNotMatch(h,/setJiaLine|setDropLanded|<WaterScene/);assert.match(w,/layoutFor\(outfit\)/);assert.match(w,/useReducedMotion\(\)/);assert.match(w,/onClick=\{onContinue\}/);assert.match(w,/onClick=\{onBack\}/);assert.doesNotMatch(w,/fetch\(|speechSynthesis|setTimeout\(|repeat:\s*Infinity|<video|<audio/);for(const lang of ["fr","en","ar","pt","es","sw"])assert.match(c,new RegExp("\\b"+lang+": \\{"));});

test("native signup details use the existing complete country catalog and shared OTP request",()=>{const h=read("app/page.tsx"),n=read(k+"NativeSignupDetailsScreen.kt");const web=[...h.matchAll(/\["([A-Z]{2})","(\+\d+)"\]/g)].map(x=>x[1]+":"+x[2]).sort();const native=[...n.matchAll(/"([A-Z]{2})" to "(\+\d+)"/g)].map(x=>x[1]+":"+x[2]).sort();assert.ok(web.length>200);assert.deepEqual(native,web);assert.match(h,/await requestEmailOtp\(details.email\)/);assert.match(h,/signupRequestInFlight.current/);assert.match(read(k+"MainActivity.kt"),/addWebMessageListener\(view, "joblyNativeSignupDetails", allowedJoblyOrigins/);assert.doesNotMatch(n,/rememberSaveable|SharedPreferences|evaluateJavascript/);});

test("initial native signup and OTP retain one hero and footer, no duplicate provider state",()=>{const n=read(k+"NativeSignupDetailsScreen.kt"),o=read(k+"NativeSignupOtpScreen.kt"),h=read("app/page.tsx"),a=read(k+"MainActivity.kt");assert.match(n,/NativeSignupOtpContent\(otp, motion/);assert.equal((n.match(/NativeAuthHero\(/g)||[]).length,1);assert.equal((n.match(/NativeKycFooter\(/g)||[]).length,1);assert.match(o,/ColumnScope.NativeSignupOtpContent/);assert.match(a,/"accepted" -> if \(state.busy && state.otp == null\)/);assert.match(h,/if \(onAccepted\) onAccepted\(details.email\); else goTo\("signup-otp"\)/);assert.match(h,/nativeDetailsVerified.current=true/);assert.doesNotMatch(h,/1500\+ offres vérifiées|corrige ton CV en 10s/);});

 test("continuous signup preserves bounded prefill, lazy country list and captures constraints before nested Column",()=>{const n=read(k+"NativeSignupDetailsScreen.kt"),a=read(k+"MainActivity.kt"),h=read("app/page.tsx");assert.match(n,/val compact = maxHeight < 420\.dp\s+Column/);assert.match(n,/NativeAuthHero\(motion, compact = compact\)/);assert.match(n,/initial: NativeSignupDetailsInput\? = null/);for(const field of ["firstName","lastName","phone","email"])assert.ok(n.includes("state.initial?."+field+".orEmpty()"));assert.match(n,/LazyColumn\(Modifier.heightIn/);assert.match(n,/formScroll.scrollTo\(0\)/);assert.match(a,/initial = prefill/);assert.match(h,/details:\{firstName:firstName.slice\(0,120\)/);});

test("signup draft handoff is time limited and bound to the verified email or originating tab",async()=>{const {parseSignupDraft,SIGNUP_DRAFT_TTL}=await import("../lib/signup-draft.ts");const now=1700000000000,d={id:"tab-a",createdAt:now,firstName:"Test",lastName:"Profil",phone:"+237612345678",country:"CM",email:"test@example.invalid"};const raw=JSON.stringify(d);assert.deepEqual(parseSignupDraft(raw,{email:"TEST@example.invalid"},now),d);assert.deepEqual(parseSignupDraft(raw,{id:"tab-a"},now),d);assert.equal(parseSignupDraft(raw,{email:"other@example.invalid"},now),null);assert.equal(parseSignupDraft(raw,{id:"tab-b"},now),null);assert.equal(parseSignupDraft(raw,{},now),null);assert.equal(parseSignupDraft(raw,{id:"tab-a"},now+SIGNUP_DRAFT_TTL+1),null);assert.equal(parseSignupDraft(JSON.stringify({...d,id:undefined}),{email:d.email},now),null);});
test("PWA cache admission denies arbitrary private image paths and personalized responses",async()=>{const {runInNewContext}=await import("node:vm");const origin="https://example.invalid";const ctx={self:{location:{origin},addEventListener(){}},URL};runInNewContext(read("public/sw.js"),ctx);const u=p=>new URL(p,origin);assert.ok(ctx.publicAsset(u("/_next/static/a.js")));assert.ok(ctx.publicAsset(u("/jobly-logo-official-transparent.png")));for(const path of ["/profile/photo.png","/api/auth/profile-photo","/_next/image?url=private","https://other.invalid/_next/static/a.js"])assert.equal(ctx.publicAsset(u(path)),false);const res=(headers)=>({ok:true,type:"basic",headers:new Headers(headers)});assert.ok(ctx.cacheable(res({"Cache-Control":"public,max-age=60"})));for(const headers of [{"Cache-Control":"private"},{"Cache-Control":"no-store"},{"Vary":"Cookie"},{"Vary":"Authorization"},{"Set-Cookie":"synthetic"}])assert.equal(ctx.cacheable(res(headers)),false);});
test("native cancel restores only bounded non-secret fields and finish has synchronous single flight",()=>{const n=read(k+"NativeSignupDetailsScreen.kt"),a=read(k+"MainActivity.kt"),h=read("app/page.tsx"),o=read("app/onboarding/page.tsx");assert.match(n,/onDraftClose\(currentDraft\(\)\)/);assert.match(a,/channel.nonce != state.nonce \|\| channel.url != webView.url/);assert.match(a,/state.otp == null && draft != null/);assert.match(h,/else if\(data.type==="cancel"\)/);assert.match(h,/if \(signupFinishInFlight.current\) return/);assert.match(o,/if \(finishInFlight.current\) return/);assert.match(h,/clearSignupDraft\(email\)/);assert.match(o,/clearSignupDraft\(email\)/);});

test("missing or expired signup draft never blocks verified owner from reentering identity",()=>{const h=read("app/page.tsx"),o=read("app/onboarding/page.tsx"),d=read("lib/signup-draft.ts");assert.match(h,/else window.location.replace\("\/onboarding"\)/);assert.match(o,/else setEditIdentity\(true\)/);assert.match(o,/\(googleSetup \|\| editIdentity\)/);assert.match(d,/function currentRaw/);assert.match(d,/window.localStorage.getItem\(SIGNUP_DRAFT_KEY\)===raw/);});

test("native final identity remains in one signup shell and reuses verified owner finalization",()=>{const n=read(k+"NativeSignupDetailsScreen.kt"),i=read(k+"NativeSignupIdentityContent.kt"),a=read(k+"MainActivity.kt"),h=read("app/page.tsx");assert.match(n,/state.identity && otp\?\.verified == true && state.identityEnabled/);assert.match(i,/PasswordVisualTransformation/);assert.match(i,/input.password == input.confirmation && input.privacyAccepted/);assert.doesNotMatch(i,/rememberSaveable|SharedPreferences|evaluateJavascript/);assert.match(a,/!state.identity \|\| !state.identityEnabled \|\| state.otp\?\.verified != true/);assert.match(h,/if\(!JOBLY_IDENTITY_V2\|\|!nativeDetailsVerified.current/);assert.match(h,/data.session.user.email_confirmed_at/);assert.match(h,/onComplete\?\.\(\)/);assert.match(h,/await completeSignupProfile/);assert.match(h,/await assertPasswordNotPwned\(password\)/);});

test("native JIA welcome uses official six-language copy and portrait assets, explicit actions only",()=>{const n=read(k+"NativeJiaWelcomeScreen.kt"),a=read(k+"MainActivity.kt"),h=read("app/page.tsx"),g=read("apps/android/app/build.gradle.kts");for(const lang of ["fr","en","ar","pt","es","sw"])assert.ok(n.includes('"'+lang+'" to WelcomeText'));assert.match(n,/welcomeLayers\(outfit\)/);assert.match(n,/onClick=onContinue/);assert.match(n,/onClick=onBack/);assert.doesNotMatch(n,/WebView|speechSynthesis|MediaPlayer|AudioTrack|HttpURLConnection/);assert.match(g,/syncWelcomePortraitAssets/);assert.match(a,/addWebMessageListener\(view, "joblyNativeJiaWelcome", allowedJoblyOrigins/);assert.match(h,/if\(d.type==="continue"\)window.location.assign\("\/ecosystem"\)/);});

test("native welcome keeps exact approved copy and all official portrait files",()=>{const n=read(k+"NativeJiaWelcomeScreen.kt"),w=read("lib/jia/first-welcome.ts");for(const lang of ["fr","en","ar","pt","es","sw"]){const line=n.split("\n").find(x=>x.includes('"'+lang+'" to WelcomeText'));assert.ok(line);const source=w.match(new RegExp("\\b"+lang+": \\{kicker:\"([^\"]*)\",title:\"([^\"]*)\",subtitle:\"([^\"]*)\",features:\\[(.*?)\\],control:\"([^\"]*)\",continue:\"([^\"]*)\",back:\"([^\"]*)\"\\}","s"));assert.ok(source);for(const value of [source[1],source[2],source[3],...Array.from(source[4].matchAll(/"([^"]+)"/g),x=>x[1]),source[5],source[6],source[7]])assert.ok(line.includes(JSON.stringify(value)),lang+" copy drift");}for(const outfit of ["blue","white","yellow"]){const layers=["torso","head","hair","glasses","eyebrows","eye_L","eye_R","mouth",...(outfit==="blue"?["scarf"]:[]),...(outfit!=="yellow"?["arm_L","arm_R","hand_L","hand_R"]:[])];for(const layer of layers)assert.ok(readFileSync("public/jia/outfits/"+outfit+"/"+layer+".webp").length>0);}});

test("appearance rotation is stable for five hours and differs at every boundary on both platforms",async()=>{const {legacyAppearanceAt,msToNextAppearance,JIA_APPEARANCE_INTERVAL_MS:I}=await import("../lib/jia/appearance-rotation.ts");assert.equal(I,18000000);assert.deepEqual(Array.from({length:24},(_,i)=>legacyAppearanceAt(i*I)),["blue","yellow","white","yellow","blue","white","blue","yellow","white","yellow","blue","white","blue","yellow","white","yellow","white","blue","white","blue","yellow","blue","white","yellow"]);for(let i=0;i<10000;i++){assert.equal(legacyAppearanceAt(i*I),legacyAppearanceAt((i+1)*I-1));assert.notEqual(legacyAppearanceAt(i*I),legacyAppearanceAt((i+1)*I));}assert.equal(msToNextAppearance(I-1),1);assert.equal(msToNextAppearance(I),I);assert.match(read(k+"NativeJiaWelcomeScreen.kt"),/NativeJiaAppearanceRotation.untilNext/);assert.match(read("lib/jia/outfit.ts"),/legacyAppearanceAt\(now\)/);});

test("reference catalogue only contains source-backed candidates, never unqualified Ultra runtime assets",()=>{const c=JSON.parse(read("assets/jia/ultra/appearance-catalog.json")),m=JSON.parse(read("assets/jia/ultra/reference-manifest.json"));assert.equal(c.references.length,new Set(m.files.map(x=>x.gitBlobSha1)).size);const seen=c.references.filter(x=>x.reviewStatus==="VISUALLY_CLASSIFIED_REFERENCE_ONLY");assert.equal(c.counts.visuallyClassifiedUniquePhotos,seen.length);for(const k of ["outfits","hairstyles","accessories"]){for(const v of c.ultraCatalog[k]){assert.equal(v.status,"REFERENCE_ONLY");assert.equal(v.asset,null);assert.ok(v.referenceShas.every(s=>seen.some(r=>r.sha===s)));}}assert.equal(c.ultraCatalog.approvedCombinations.length,0);assert.equal(c.counts.qualifiedUltraLooks,0);});
test("modular Ultra selection requires exact identity, qualification and never repeats across five-hour boundaries",async()=>{const {selectUltraLook,eligibleUltraLooks}=await import("../lib/jia/ultra-appearance-policy.ts");const identity="a".repeat(64),I=18000000;const looks=Array.from({length:8},(_,i)=>({id:"look-"+i,outfit:"outfit-"+i,hairstyle:"hair-"+i,accessories:[],status:"QUALIFIED",identitySha256:identity,assetSha256:"b".repeat(64),rigPassed:true,visualPassed:true,rightsCleared:true}));assert.equal(selectUltraLook([],identity,0),null);assert.equal(selectUltraLook([{...looks[0],visualPassed:false}],identity,0),null);assert.equal(selectUltraLook(looks,"c".repeat(64),0),null);assert.equal(eligibleUltraLooks([...looks,{...looks[0],id:"draft",status:"REFERENCE_ONLY"}],identity).length,8);for(let n=2;n<=8;n++){const list=looks.slice(0,n);for(let i=0;i<500;i++){assert.equal(selectUltraLook(list,identity,i*I).id,selectUltraLook(list,identity,(i+1)*I-1).id);assert.notEqual(selectUltraLook(list,identity,i*I).id,selectUltraLook(list,identity,(i+1)*I).id);}for(let i=0;i<10;i++)assert.equal(new Set(Array.from({length:n},(_,k)=>selectUltraLook(list,identity,(i*n+k)*I).id)).size,n);}});

test("ecosystem selection preserves existing destinations and accessible scrollable controls",()=>{const e=read("components/EcosystemSelector.tsx"),p=read("app/ecosystem/page.tsx");for(const href of ["/dashboard","/recruiter","/partner","/institution"])assert.ok(e.includes('"'+href+'"'));assert.match(e,/role="group"/);assert.doesNotMatch(e,/role="listitem"/);assert.match(e,/grid-cols-1/);assert.match(e,/min-h-\[48px\]/);assert.doesNotMatch(p,/h-\[100dvh\] overflow-hidden/);});

test("native drawer supplements exactly existing Web role destinations, no query-bound grants",async()=>{const {ALPHA_NATIVE_SECONDARY,alphaPrimary,alphaNativeActive}=await import("../lib/alpha-navigation.ts");const n=read(k+"AlphaNativeNavigation.kt");for(const [role,items] of Object.entries(ALPHA_NATIVE_SECONDARY)){assert.ok(alphaPrimary(role).length<=4);for(const item of items){assert.ok(!item.href.includes("?"));assert.equal(alphaNativeActive(role,item.href),item.href);assert.ok(n.includes('AlphaTab("'+item.href+'", '+JSON.stringify(item.label)+', '+JSON.stringify(item.en)));}}assert.equal(alphaNativeActive("partner","/admin/accounts"),null);assert.equal(alphaNativeActive("mobility-FINANCE","/bons-plans/mobility/partner/logements"),null);assert.match(n,/AlphaRoutes.destinations\(s.role\)/);assert.match(read(k+"AlphaNativeShell.kt"),/verticalScroll\(rememberScrollState\(\)\)/);assert.match(read("components/BottomNav.tsx"),/alphaPrimary\(alphaRole\)/);});

test("Ultra full wardrobe coverage fails closed until every observed variant and combination is qualified",async()=>{const {ultraCoverage}=await import("../lib/jia/ultra-appearance-policy.ts");const c=JSON.parse(read("assets/jia/ultra/appearance-catalog.json")),u=c.ultraCatalog,identity="a".repeat(64);const required={outfits:u.outfits.map(x=>x.id),hairstyles:u.hairstyles.map(x=>x.id),accessories:u.accessories.map(x=>x.id),pendingReferences:c.counts.visualReviewPending,observedCombinations:u.observedCombinations};const blocked=ultraCoverage(required,[],identity);assert.equal(blocked.ready,false);assert.equal(blocked.missingOutfits.length,required.outfits.length);assert.equal(blocked.missingHairstyles.length,required.hairstyles.length);assert.equal(blocked.missingAccessories.length,required.accessories.length);const fixtures=u.observedCombinations.map((x,i)=>({...x,id:"fixture-"+i,status:"QUALIFIED",identitySha256:identity,assetSha256:"b".repeat(64),rigPassed:true,visualPassed:true,rightsCleared:true}));assert.equal(ultraCoverage(required,fixtures,identity).ready,false);const reviewed={...required,pendingReferences:0};assert.equal(ultraCoverage(reviewed,fixtures,identity).ready,true);assert.equal(ultraCoverage(reviewed,fixtures.slice(1),identity).ready,false);assert.equal(ultraCoverage(reviewed,fixtures.map(x=>({...x,rightsCleared:false})),identity).ready,false);assert.equal(ultraCoverage(reviewed,fixtures,"c".repeat(64)).ready,false);assert.equal(u.approvedCombinations.length,0);});

test("release command incorporates wardrobe gate and validates every approved asset",async()=>{const {appearanceReleaseErrors}=await import("./jia-appearance-release-gate.mjs");const c=JSON.parse(read("assets/jia/ultra/appearance-catalog.json")),m=JSON.parse(read("assets/jia/ultra/reference-manifest.json")),r=JSON.parse(read("assets/jia/ultra/release-candidate.json"));assert.ok(appearanceReleaseErrors(c,m,r,"a".repeat(64),()=>{}).includes("No qualified rotating appearance"));const q=read("scripts/jia-ultra-qualify.mjs");assert.match(q,/releaseErrors.push\(\.\.\.appearanceReleaseErrors/);assert.match(q,/sha256\(bytes\)!==look.assetSha256/);assert.match(q,/ultraStructuralErrors\(parseGlb\(bytes\)\)/);});

test("native ecosystem uses exact destinations, official images and existing Web selection handler",()=>{const n=read(k+"NativeEcosystemScreen.kt"),m=read(k+"MainActivity.kt"),w=read("components/EcosystemSelector.tsx"),g=read("apps/android/app/build.gradle.kts");for(const id of ["talent","recruiter","partner"]){assert.ok(n.includes('NativeEcosystemItem("'+id+'"'));assert.ok(w.includes('id: "'+id+'"'));}for(const p of ["talent-20.jpg","recruiter-40.jpg","partner-22.jpg"]){assert.ok(n.includes(p));assert.ok(g.includes(p));assert.ok(readFileSync("assets/ecosystem/"+p).length>0);}assert.match(m,/!NativeEcosystemContract.accepts\(url,origin\)/);assert.match(m,/!NativeEcosystemContract.validAction\(action\)/);assert.match(w,/if\(eco\)\{used=true;select\(eco\);\}/);assert.match(w,/data.nonce!==nonce/);assert.match(w,/jobly:last-ecosystem/);assert.doesNotMatch(n,/WebView|access_token|SharedPreferences/);});

test("native optional photo stays bounded, explicit and memory-only and reuses private server upload",()=>{const p=read(k+"NativeProfilePhoto.kt"),n=read(k+"NativeSignupIdentityContent.kt"),a=read(k+"MainActivity.kt"),h=read("app/page.tsx");assert.match(p,/ActivityResultContracts.GetContent/);assert.match(p,/MAX_BYTES=512\*1024/);assert.match(p,/Bitmap.CompressFormat.JPEG/);assert.doesNotMatch(p,/SharedPreferences|FileOutputStream|evaluateJavascript|HttpURLConnection/);assert.match(n,/!photoWorking&&NativeSignupIdentityContract.valid/);assert.match(a,/Base64.encodeToString\(it,android.util.Base64.NO_WRAP\)/);assert.match(h,/binary.length>512\*1024/);assert.match(h,/privacyAccepted:true,photo:nativePhoto/);assert.match(h,/fetch\("\/api\/auth\/profile-photo"/);});

test("approved Talent identity hero remains right sided, preserves alpha-only source and account actions",()=>{const h=read("components/TalentHero.tsx"),a=read("components/AlphaCandidateOverview.tsx"),d=read("app/dashboard/page.tsx"),p=read("components/PageHeader.tsx"),css=read("app/globals.css");assert.match(h,/ctx.drawImage\(src,0,0\)/);assert.match(h,/originalPixels.data\[i\]=Math.round\(originalPixels.data\[i\]\*rgba.data\[i\]\/255\)/);assert.match(h,/URL.revokeObjectURL/);assert.match(h,/SIGNED_OUT/);assert.doesNotMatch(h,/method:"POST"|form.append|localStorage/);assert.match(a,/<TalentHero/);assert.match(d,/portraitHome/);assert.match(p,/immersiveHome\?homeOptions/);assert.match(p,/MoreHorizontal size=\{26\}/);assert.match(css,/grid-column:2;grid-row:1/);assert.match(css,/jobly-identity-reveal 950ms/);assert.match(css,/prefers-reduced-motion:reduce/);});

test("dashboard clears owner-bound portrait and metrics on session change, physical right preserved",()=>{const d=read("app/dashboard/page.tsx"),h=read("components/TalentHero.tsx"),css=read("app/globals.css");assert.match(d,/session\?\.user.id!==ownerAuthId/);assert.match(d,/setData\(null\);setJobs\(null\);setApplications\(null\)/);assert.match(d,/subscription.unsubscribe/);assert.match(h,/matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);assert.match(css,/\.jobly-identity-hero\{direction:ltr\}/);});

test("Talent portrait uses bounded differential parallax and reduced motion safeguards",()=>{const h=read("components/TalentHero.tsx"),c=read("app/globals.css"),p=read("docs/design/JOBLY-PROMPT-MAITRE-IMMERSIVE-360-20261210.md");assert.match(h,/IntersectionObserver/);assert.match(h,/Math.min\(32,/);assert.match(h,/cancelAnimationFrame/);assert.match(h,/saveData/);assert.match(c,/--identity-depth/);assert.match(c,/\* -.46/);assert.match(c,/jobly-identity-reveal 950ms/);assert.match(c,/drop-shadow\(/);assert.match(c,/prefers-reduced-motion:reduce/);assert.match(c,/prefers-reduced-data:reduce/);assert.match(p,/parallaxe modérée bidirectionnelle/);});

test("Talent dashboard preserves independent authenticated reads and never invents unavailable metrics or job attributes",()=>{const d=read("app/dashboard/page.tsx");for(const path of ["/api/profile","/api/jobs","/api/applications","/api/talent/ai-bonus"])assert.ok(d.includes(path));assert.match(d,/const readDashboard = async/);assert.match(d,/catch \{ return null; \}/);assert.match(d,/cache: "no-store"/);assert.match(d,/applications\?\.counters\?\.envoyees \?\? null/);assert.match(d,/jobs\?\.totalAvailable \?\? null/);assert.match(d,/Compatibilité indisponible/);assert.match(d,/Lieu non précisé/);assert.match(d,/Modalité non précisée/);assert.doesNotMatch(d,/job\.location \|\| "Yaoundé, Cameroun"|: " · Télétravail partiel"/);});

test("native Talent keeps physical-right bounded motion and explicit callbacks",()=>{const n=read(k+"NativeTalentHomeScreen.kt");assert.match(n,/LocalLayoutDirection provides LayoutDirection.Ltr/);assert.match(n,/NativeTalentHomeContract.accepts\(it\)/);assert.match(n,/onSearch\(query.trim\(\)\)/);assert.match(n,/data.portrait\?\.let/);assert.match(n,/value\?\.takeIf/);assert.match(n,/coerceIn\(0f,limit\)/);assert.match(n,/tween\(950\)/);assert.match(n,/motion&&data.allowMotion&&data.cutout/);assert.doesNotMatch(n,/SharedPreferences|HttpURLConnection|WebView/);});

test("Talent preview is explicit, owner bound, bounded and never transfers a credential or private photo URL",()=>{const w=read("components/NativeTalentPreview.tsx"),a=read(k+"MainActivity.kt"),n=read(k+"NativeTalentSnapshot.kt"),d=read("app/dashboard/page.tsx");assert.match(w,/data.session\?\.user.id!==owner/);assert.match(w,/channel.current!==ch/);assert.match(w,/jobly:device-session-revoked/);assert.match(w,/ch.allowed.has\(body.value\)/);assert.match(w,/URLSearchParams/);assert.doesNotMatch(w,/access_token|profilePhotoUrl|heroPhotoUrl|localStorage|sessionStorage/);assert.match(a,/url != baseUrl\+"\/dashboard"/);assert.match(a,/!alphaNavigation.matchesOwner\(owner\)/);assert.match(a,/raw.length>8192/);assert.match(a,/installNativeTalentBridge\(this\)/);assert.match(n,/list.length\(\)<=3/);assert.match(n,/value.toDouble\(\)==value.toInt\(\).toDouble\(\)/);assert.match(d,/owner=\{loadedOwner\}/);});

test("local portrait derivative is bounded and checked against the same nonce and session",()=>{const w=read("components/NativeTalentPreview.tsx"),a=read(k+"MainActivity.kt"),n=read(k+"NativeTalentPortrait.kt");assert.match(w,/currentSrc.startsWith\('blob:'\)/);assert.match(w,/fresh.data.session\?\.user.id===owner/);assert.match(w,/png.length<=840000/);assert.match(a,/nativeTalentChannel\?\.nonce!=nonce/);assert.match(a,/raw.length>850_000/);assert.match(n,/bounds.outWidth in 1\.\.512/);assert.match(n,/bounds.outMimeType=="image\/png"/);assert.doesNotMatch(n,/FileOutputStream|HttpURLConnection|SharedPreferences/);});

test("late Talent portrait upgrades once and observers are cleaned on closure; ADMIN reuses server authorization",()=>{const w=read("components/NativeTalentPreview.tsx"),a=read(k+"MainActivity.kt"),h=read("lib/admin-context-client.ts"),p=read("components/PageHeader.tsx");assert.match(w,/new MutationObserver/);assert.match(w,/observer.disconnect/);assert.match(w,/ch.stopPortrait\?\.\(\)/);assert.match(w,/next<=rank/);assert.match(w,/epoch.current!==opening/);assert.match(a,/previous.cutout \|\| \(previous.portrait!=null && !cutout\)/);assert.match(a,/data.canSwitchAdmin && value.isEmpty/);assert.match(h,/fetch\("\/api\/me"/);assert.match(h,/fetch\("\/api\/admin\/context"/);assert.match(p,/openAdminContext/);assert.match(w,/openAdminContext\(ch.owner\)/);for(const route of ["/bons-plans","/abonnement","/offline"])assert.ok(w.includes(route));});

test("Talent native six-language parity, accessible responsive layout and persistent navigation",()=>{const n=read(k+"NativeTalentHomeScreen.kt"),c=read(k+"NativeTalentCopy.kt"),a=read(k+"MainActivity.kt"),w=read("components/NativeTalentPreview.tsx");for(const lang of ["fr","en","ar","pt","es","sw"])assert.ok(c.includes('"'+lang+'"'));for(const m of n.matchAll(/copy\("([^"]+)","([^"]+)"\)/g))assert.ok(c.includes(JSON.stringify(m[1])),m[1]);assert.match(a,/it in NativeTalentCopy.languages/);assert.match(n,/density.fontScale>=1.5f/);assert.match(n,/heroPortrait\(Modifier.align\(Alignment.End\)/);assert.match(n,/NavigationRail\(/);assert.match(n,/NavigationBar\(/);assert.match(n,/LayoutDirection.Rtl/);assert.match(w,/image.src!==image.currentSrc/);assert.match(w,/if\(!ch.stopPortrait\)/);});

test("Talent bridge qualification includes real listener fixture, alpha PNG and explicit hosted provenance",()=>{const b=read("apps/android/app/src/androidTest/java/com/jobly/android/NativeTalentBridgeTest.kt"),p=read("apps/android/app/src/androidTest/java/com/jobly/android/NativeTalentPortraitTest.kt"),a=read(k+"MainActivity.kt"),y=read(".github/workflows/android-jia.yml");assert.match(b,/shouldInterceptRequest/);assert.match(b,/web.loadUrl\(base\+route\)/);assert.match(b,/original.doUpdateVisitedHistory/);assert.match(b,/other-owner/);assert.match(b,/wrong-nonce/);assert.match(b,/ALPHA_NAV_RESET/);assert.match(p,/Color.alpha/);assert.match(p,/png\(513,1\)/);assert.match(a,/clearNativeTalent\(\); clearNativeJobs\(\); alphaNonce = null; return/);assert.match(y,/hosted_exact_sha=NOT_VERIFIED/);});

test("B4.3 native job catalog preserves existing source identity and side effects remain in Web",()=>{const n=read(k+"NativeJobsScreen.kt"),w=read("components/JoblyOfferFeed.tsx");assert.match(n,/NativeTalentHomeContract.offerRoute/);assert.match(n,/distinctBy\{it.source\+":"\+it.id\}/);assert.match(n,/LazyColumn/);assert.match(n,/j.expired==false/);assert.match(n,/j.match\?\.let/);assert.doesNotMatch(n,/HttpURLConnection|SharedPreferences|\/api\/applications|\/api\/cv-share/);assert.match(w,/function validFeedCount/);assert.match(w,/feedMeta.totalAvailable !== null/);assert.match(w,/q.slice\(0, 200\)/);});

test("Jobs preview is owner-bound and read-only; exact origin, route and list allowlist",()=>{const w=read("components/NativeJobsPreview.tsx"),f=read("components/JoblyOfferFeed.tsx"),a=read(k+"MainActivity.kt"),p=read(k+"NativeJobsSnapshot.kt");assert.match(w,/latest.current.owner!==ch.owner/);assert.match(w,/data.session\?\.user.id!==ch.owner/);assert.match(w,/ch.allowed.has\(body.value\)/);assert.match(w,/raw.length>600000/);assert.match(f,/setLoadedOwner\(requestOwner\)/);assert.match(a,/val route=url.removePrefix\(baseUrl\)/);assert.match(a,/val detail=route!="\/jobs"/);assert.match(a,/alphaNavigation.matchesDetailOwner\(owner,route\)/);assert.match(a,/NativeJobsContract.route\(detailSnapshot.offer\)!=route/);assert.match(read(k+"AlphaNativeNavigation.kt"),/state\?\.route==route&&Regex/);assert.match(a,/alphaNavigation.matchesJobsOwner\(owner\)/);assert.match(a,/data.offers.orEmpty\(\).any/);assert.match(p,/array.length\(\)<=400/);assert.doesNotMatch(w,/access_token|\/api\/applications|\/api\/cv-share/);});

test("Jobs fixture exercises real listener pagination and session reset",()=>{const b=read("apps/android/app/src/androidTest/java/com/jobly/android/NativeTalentBridgeTest.kt");assert.match(b,/trustedJobsCatalogPaginationDetailAndReset/);assert.match(b,/loadFixture\(fixture,"\/jobs"\)/);assert.match(b,/action==='more'/);assert.match(b,/snapshot.offers.push/);});

test("Jobs native favorite and basket actions reuse owner scoped Web state without submission",()=>{const w=read("components/JoblyOfferFeed.tsx"),p=read("components/NativeJobsPreview.tsx"),a=read(k+"MainActivity.kt");assert.match(w,/application-basket:"\+owner/);assert.match(w,/applicationStateOwner!==owner/);assert.match(w,/basketOwner===loadedOwner/);assert.match(p,/current.onFavorite\(job,body.action==="save"\)/);assert.match(p,/current.onBasket\(job,body.action==="basketAdd"\)/);assert.match(a,/"basketAdd"->data.offers/);assert.doesNotMatch(p,/\/api\/applications|\/submit|access_token/);});

test("Job detail uses actual owner-bound matching handoff and preserves legacy sections and expiration",()=>{const d=read("app/jobs/[id]/page.tsx"),w=read("components/JoblyOfferFeed.tsx"),h=read("lib/job-detail-match-handoff.ts"),n=read(k+"NativeJobDetailScreen.kt");assert.match(d,/readDetailMatch\(owner,params.id,source\)/);assert.match(d,/matchScore===null\?"—"/);assert.match(d,/job.platformExpired===true/);assert.match(d,/sectionValues\[section\]=mergeSection\(section\)/);assert.match(d,/controller.abort/);assert.match(w,/publishDetailMatches\(loadedOwner,jobs\)/);assert.match(h,/current.owner===owner/);assert.match(h,/Date.now\(\)\+120_000/);assert.doesNotMatch(h,/localStorage|sessionStorage|candidateValue|access_token/);assert.match(n,/NativeJobDetailContract/);assert.doesNotMatch(n,/HttpURLConnection|\/api\/applications|SharedPreferences/);});

test("Native detail navigation consumes one exact owner route intent and keeps full Web fallback",()=>{
 const h=read("lib/job-detail-match-handoff.ts"),p=read("components/NativeJobsPreview.tsx"),d=read("app/jobs/[id]/page.tsx");
 assert.match(h,/nativeDetailIntent=null/);
 assert.match(h,/value.owner===owner&&value.route===route&&value.expires>Date.now\(\)/);
 assert.match(p,/requestNativeDetail\(ch.owner,body.value\)/);
 assert.match(d,/consumeNativeDetail\(owner,route\)/);
 assert.match(d,/jobly:alpha-native-ready/);
 assert.match(d,/generation!==detailGeneration.current/);
 assert.match(d,/detailBridge.current\?\.close/);
});
test("Application review remains explicit and distinguishes pending proof from confirmed submission",()=>{
 const p=read("app/applications/review/[id]/page.tsx");
 assert.match(p,/session\?\.user.id!==owner/);
 assert.match(p,/body.application\?\.id!==params.id/);
 assert.match(p,/generation.current!==epoch/);
 assert.match(p,/inFlight.current/);
 assert.match(p,/body.submitted!==true/);
 assert.match(p,/r.status===202\|\|body.pendingProof===true/);
 assert.match(p,/disabled=\{!ready\|\|sending\}/);
 assert.match(p,/onClick=\{\(\) => void confirm\(\)\}/);
});

test("Application native preview contains readiness flags only and exact owner route",()=>{
 const a=read(k+"MainActivity.kt"),n=read(k+"NativeJobDetailScreen.kt"),p=read("app/applications/review/[id]/page.tsx");
 assert.match(a,/alphaNavigation.matchesReviewOwner\(owner,route\)/);
 assert.match(a,/NativeApplicationReviewContract.route\(reviewSnapshot.id\)!=route/);
 assert.match(n,/it in setOf\("id","title","company","status","channel","hasLetter","hasCv","hasRecipient"\)/);
 assert.match(p,/hasLetter:!!letter.trim\(\)/);
 assert.match(p,/preview.current\?\.\(\);generation.current\+\+/);
 assert.match(n,/This preview never submits/);
});
test("Application timeline records actual dates and excludes preparation from sent counts",()=>{
 const a=read("app/api/applications/route.ts"),p=read("app/candidatures/page.tsx");
 assert.match(a,/submittedAt:app.submittedAt\?\?null/);
 assert.match(a,/envoyees:results.filter\(a=>Boolean\(a.submittedAt\)/);
 assert.match(p,/date\(app.submittedAt\)/);
 assert.match(p,/date\(app.viewedAt\)/);
 assert.match(p,/Missing dates are not inferred/);
 assert.match(p,/sessionEpoch.current!==epoch/);
});

test("Native tracking is owner bound, date based and uses a bounded action contract",()=>{
 const a=read(k+"MainActivity.kt"),n=read(k+"NativeJobDetailScreen.kt"),p=read("app/candidatures/page.tsx");
 assert.match(a,/alphaNavigation.matchesTimelineOwner\(owner\)/);
 assert.match(a,/NativeApplicationTimelineContract.parse\(rawSnapshot\)/);
 assert.match(n,/it in setOf\("id","title","company","status","createdAt","submittedAt","viewedAt","interviewAt","statusSource"\)/);
 assert.match(n,/isLenient=false/);
 assert.match(p,/previewEpoch.current!==attempt/);
 assert.match(p,/data.session\?\.user.id!==owner/);
 assert.match(p,/submittedAt:date\(app.submittedAt\)/);
 assert.match(p,/apps.some\(a=>a.id===app.id\)/);
});

test("Private native editor is opt-in and secure, and uses existing explicit Web submission",()=>{
 const a=read(k+"MainActivity.kt"),n=read(k+"NativeJobDetailScreen.kt"),p=read("app/applications/review/[id]/page.tsx");
 assert.match(n,/securePolicy=SecureFlagPolicy.SecureOn/);
 assert.match(n,/checked&&NativeApplicationEditorContract.canConfirm/);
 assert.match(n,/privateText\("letter",30000\)/);
 assert.match(a,/body.optString\("mode"\)=="editor"/);
 assert.match(a,/"reviewConfirm"->editor!=null&&NativeApplicationEditorContract.canConfirm/);
 assert.match(a,/nativeEditor=null/);
 assert.match(p,/openPreview\("editor"\)/);
 assert.match(p,/mode!=="editor"\|\|!connected/);
 assert.match(p,/fresh.data.session\?\.user.id!==owner/);
 assert.match(p,/await confirmNative\(edited\)/);assert.match(p,/before.recipient!==data.recipient/);assert.match(p,/after\?\.application.status==="SUBMITTED"/);
 assert.match(p,/body:JSON.stringify\(\{letterText:edited\}\)/);
});
test("Timeline review shortcut is limited to the exact selected prepared application",()=>{
 const a=read(k+"MainActivity.kt"),p=read("app/candidatures/page.tsx");
 assert.match(a,/"timelineReview"->value.isEmpty\(\)&&row.status in setOf\("PREPARED","USER_REVIEW"\)/);
 assert.match(p,/msg.id!==app.id/);assert.match(p,/msg.value===app.id/);
 assert.match(p,/fresh.data.session\?\.user.id!==owner/);
 assert.match(p,/router.push\("\/applications\/review\/"\+encodeURIComponent\(app.id\)\)/);
});

test("Native tracking mutations require explicit confirmation, owner and recruiter conflict protection",()=>{
 const a=read(k+"MainActivity.kt"),n=read(k+"NativeJobDetailScreen.kt"),p=read("app/candidatures/page.tsx"),api=read("app/api/applications/[id]/route.ts");
 assert.match(n,/data.statusSource!="CANDIDATE"/);
 assert.match(n,/confirmed&&NativeApplicationTimelineContract.permits/);
 assert.match(n,/securePolicy=SecureFlagPolicy.SecureOn/);
 assert.match(a,/NativeApplicationTimelineContract.permits\(row,action,value\)/);
 assert.match(a,/put\("id",row.id\)/);
 assert.match(p,/if\(payload\)await patch\(app.id,payload,true\)/);assert.match(p,/body.application\?\.id===id&&exact/);
 assert.match(p,/fresh.data.session\?\.user.id!==owner/);
 assert.match(p,/patchBusy.current/);
 assert.match(api,/actions.length!==1/);
 assert.match(api,/existing.statusSource==="RECRUITER"/);
 assert.match(api,/eq\("status",existing.status\)/);
 assert.match(api,/eq\("statusSource",existing.statusSource\)/);
 assert.match(api,/eq\("updatedAt",existing.updatedAt\)/);
 assert.match(api,/if\(!data\)return conflict\(\)/);
});

test("CV hub uses empty payload, exact owner and existing document routes",()=>{
 const a=read(k+"MainActivity.kt"),n=read(k+"NativeJobDetailScreen.kt"),p=read("app/talent/cvs/page.tsx");
 assert.match(a,/alphaNavigation.matchesCvOwner\(owner\)/);
 assert.match(a,/NativeCvHubContract.valid\(rawSnapshot\)/);
 assert.match(n,/snapshot.length\(\)==0/);
 assert.match(n,/val actions=setOf\("web","cvStudio","cvOriginal","cvEditSave","cvEditPreview"\)/);
 assert.match(p,/snapshot:\{draft\}/);assert.match(n,/fun permits\(action:String,value:String,current:Map/);assert.match(p,/if\(!validDraft\(changed\)\)return/);assert.match(p,/await save\(next\)/);
 assert.match(p,/router.push\(msg.action==="cvStudio"\?"\/cv":"\/talent\/cvs\/original"\)/);
 assert.match(p,/TalentCVWorkspace key=\{owner\} owner=\{owner\}/);
 assert.doesNotMatch(p,/localStorage\.(getItem|setItem)/);
 assert.match(p,/refreshed.data.session\?\.user.id===owner/);
 assert.match(p,/if \(!included&&!paymentId\)/);
});
test("Original CV viewer revokes stale document visibility on session change",()=>{
 const p=read("app/talent/cvs/original/page.tsx");
 assert.match(p,/controller.abort\(\);setUrl\(""\)/);
 assert.match(p,/fresh.data.session\?\.user.id!==owner/);
 assert.match(p,/jobly:device-session-revoked/);
 assert.match(p,/referrerPolicy="no-referrer"/);
});

test("Career Journey native projection is owner-bound, factual and does not duplicate the career engine",()=>{
 const a=read(k+"MainActivity.kt"),n=read(k+"NativeJobDetailScreen.kt"),p=read("app/career-journey/page.tsx");
 assert.match(a,/alphaNavigation.matchesCareerJourneyOwner\(owner\)/);
 assert.match(a,/NativeCareerJourneyContract.parse\(rawSnapshot\)/);
 assert.match(n,/it in setOf\("readiness","gaps","missions","goals","followUp","nextAction","missionRows","goalRows","partial","recommendationRows","reviewRows","reviewFrequency","canPeriodicReview","evidenceRows","scenarioRows","missingData"\)/);
 assert.match(n,/count\("readiness",100\)/);
 assert.match(p,/record.journey\?\.latestReadiness/);
 assert.match(p,/session.user.id!==expected/);
 assert.match(p,/epochRef.current===epoch/);
 assert.match(p,/if\(saved\)setEvidenceFor\(null\)/);
 for(const path of ["/career-os","/career-gps","/career-gap","/readiness","/opportunity-radar"])assert.ok(p.includes(path));
});

test("Career GPS Gap and Readiness reuse server Career OS with bounded route and owner scopes",()=>{
 const a=read(k+"MainActivity.kt"),n=read(k+"NativeCareerProjectionScreen.kt"),p=read("components/career/CareerSurface.tsx"),h=read("components/career/useCareerOs.ts");
 assert.match(a,/alphaNavigation.matchesCareerProjectionOwner\(owner,route\)/);
 assert.match(a,/NativeCareerProjectionContract.parse\(rawSnapshot,route\)/);
 assert.match(n,/val kind=routes\[route\]\?:error\("route"\);require\(o.getString\("kind"\)==kind\)/);
 assert.match(n,/a.length\(\)<=60/);
 assert.match(n,/NativeCareerBackWindow\(motion,dismiss,content\)/);
 assert.match(read(k+"NativeCareerBackWindow.kt"),/securePolicy\s*=\s*SecureFlagPolicy\.SecureOn/);
 assert.match(p,/session\?\.data.session\?\.user.id!==expected/);
 assert.match(p,/fresh.data.session\?\.user.id!==expected/);
 assert.match(p,/score\(c.readiness\)/);
 assert.match(p,/c.roadmap.map/);
 assert.match(p,/c.gap.map/);
 assert.match(p,/Object.entries\(c.dimensions\)/);
 assert.match(h,/fresh.data.session\?\.user.id!==expected/);
 assert.match(h,/if\(revoked.current\)return/);
 assert.match(h,/sequence.current===seq/);
});

test("Radar uses owner-bound sampled offers with evaluated scores and exact expiring routes",()=>{
 const a=read(k+"MainActivity.kt"),n=read(k+"NativeCareerProjectionScreen.kt"),p=read("components/career/CareerSurface.tsx"),h=read("components/career/useCareerOs.ts");
 assert.match(n,/"\/opportunity-radar" to "radar"/);
 assert.match(n,/offers.length\(\)<=4/);
 assert.match(n,/seen.add\(source\+":"\+id\)/);
 assert.match(a,/projection.radarOffers.none\{it.route==value/);
 assert.match(a,/projectionSnapshot!=null&&expires-System.currentTimeMillis\(\) !in 1L\.\.120000L/);
 assert.match(p,/feed.owner!==expected/);
 assert.match(p,/feed.receivedAt\?\?0\)\+120000/);
 assert.match(p,/Array.isArray\(j.matchBreakdown\)/);
 assert.match(p,/offers.find\(o=>/);
 assert.match(p,/requestNativeDetail\(expected,target\)/);
 assert.match(h,/setReceivedAt\(requestedAt\)/);
 assert.match(h,/cache:"no-store"/);
});

test("Career Journey management actions are confirmed, bounded and routed to canonical server transitions",()=>{
 const a=read(k+"MainActivity.kt"),n=read(k+"NativeJobDetailScreen.kt"),p=read("app/career-journey/page.tsx"),api=read("app/api/career-journey/route.ts"),engine=read("lib/careerJourney.ts");
 assert.match(n,/NativeCareerJourneyContract.permits\(data,o.toString\(\)\)/);
 assert.match(n,/a.length\(\)<=20/);
 assert.match(a,/NativeCareerJourneyContract.permits\(journey,value\)/);
 assert.match(p,/missionRows.some/);
 assert.match(p,/expectedStatus:raw.expectedStatus/);
 assert.match(p,/close\(\);autoOpened.current=null;await post\(payload,true\)/);
 assert.match(api,/expectedStatus: body.expectedStatus/);
 assert.match(engine,/patch.expectedStatus !== undefined && patch.expectedStatus !== mission.status/);
 assert.match(engine,/Object.prototype.hasOwnProperty.call\(transitions,action\)/);
 assert.match(engine,/eq\("status", mission.status\)/);
});

test("Native field declarations are explicit, unverified, owner-scoped and replay-safe",()=>{
 const n=read(k+"NativeJobDetailScreen.kt"),p=read("app/career-journey/page.tsx"),api=read("app/api/career-journey/route.ts");
 assert.match(n,/data.missionRows.any\{it.id==o.getString\("missionId"\)\}/);
 assert.match(n,/Personal, unverified declaration. No file attached./);
 assert.match(n,/toDoubleOrNull\(\)\?\.takeIf\{it.isFinite\(\)/);
 assert.match(p,/requestId:crypto.randomUUID\(\)/);
 assert.match(p,/acceptedByUser:true/);
 assert.match(p,/recoveryRef.current&&recoveryRef.current!==body/);
 assert.match(p,/recoveryRef.current=null;setRecovery\(null\)/);
 assert.match(p,/Renvoyer la même déclaration/);
 assert.match(api,/id:body.requestId,userId:ctx.user.id/);
 assert.match(api,/type:"DECLARATION",provenance:"DECLARED"/);
 assert.match(api,/verified:false,acceptedByUser:true/);
 assert.match(api,/eq\("id",row.id\).eq\("userId",ctx.user.id\)/);
 assert.match(api,/saved.error\?\.code==="23505"/);
 assert.match(api,/same\(replay.data\)/);
});

test("Native Journey recommendations and periodic reviews use recorded data and enforce plan and consent",()=>{
 const n=read(k+"NativeJobDetailScreen.kt"),p=read("app/career-journey/page.tsx"),api=read("app/api/career-journey/route.ts");
 assert.match(n,/rows\("recommendationRows"\).also\{require\(it.size<=10\)\}/);
 assert.match(n,/rows\("reviewRows"\).also\{require\(it.size<=5\)\}/);
 assert.match(n,/"CREATE_REVIEW"->o.length\(\)==1&&data.canPeriodicReview==true&&data.followUp==true/);
 assert.match(p,/sourceRecommendations=Array.isArray\(record.recommendations\)/);
 assert.match(p,/sourceReviews=Array.isArray\(record.reviews\)/);
 assert.match(p,/canPeriodicReview===true&&snapshot.followUp===true/);
 assert.match(p,/action:"CREATE_REVIEW",expectedFrequency:reviewFrequency/);
 assert.match(api,/if\(!rights.canPeriodicReview\)/);
 assert.match(api,/eq\("consentFollowUp",true\).eq\("reviewFrequency",body.expectedFrequency\)/);
 assert.match(api,/ctx.journey.reviewFrequency!==body.expectedFrequency/);
 assert.match(api,/enforceCareerReviewLimit\(request, ctx.supabase, ctx.user.id\)/);
});


test("B6 catalogs use owner-bound route and nonce, fresh canonical GET and no token projection",()=>{
 const n=read(k+"NativeB6CatalogScreen.kt"),a=read(k+"MainActivity.kt"),w=read("components/NativeB6CatalogPreview.tsx");
 for(const term of ['"/campus"','"/communities"','SecureFlagPolicy.SecureOn','NativeB6CatalogContract','FilterChip'])assert.ok(n.includes(term),term);
 assert.match(a,/alphaNavigation.matchesB6Owner\(owner,route\)/);
 assert.match(a,/NativeB6CatalogContract.parse\(rawSnapshot,route\)/);
 assert.match(a,/NativeB6CatalogContract.permits\(catalog,action,value\)/);
 assert.match(a,/nativeB6Catalog=null;nativeJobsOwner=null/);
 for(const term of ['"/api/campus/opportunities"','"/api/campus/institutions"','"/api/community"','cache:"no-store"','jobly:device-session-revoked','fresh?.user.id!==owner','expiresAt<=Date.now()','snapshot.rows.some'])assert.ok(w.includes(term),term);
 assert.doesNotMatch(w,/localStorage|sessionStorage/);
 assert.doesNotMatch(w.slice(0,w.indexOf('if(detail?.kind==="communities"&&(msg.action==="join"||msg.action==="publish"))')),/method:\s*"POST"/);
 assert.match(read("app/campus/page.tsx"),/NativeB6CatalogPreview route="\/campus"/);
 assert.match(read("app/communities/page.tsx"),/NativeB6CatalogPreview route="\/communities"/);
});


test("B6 Events catalog remains read-only and public Pass checks canonical endpoint without caching",()=>{
 const w=read("components/NativeB6CatalogPreview.tsx"),n=read(k+"NativeB6CatalogScreen.kt"),p=read(k+"NativePublicPassScreen.kt");
 for(const term of ['"/events"','"/bons-plans"','"/api/events"','"/api/bon-plans?limit=50"','standaloneReady'])assert.ok(w.includes(term),term);
 assert.match(n,/href=="\/events\/"\+id/);
 assert.match(read("app/events/page.tsx"),/NativeB6CatalogPreview route="\/events"/);
 assert.match(read("app/bons-plans/page.tsx"),/NativeB6CatalogPreview route="\/bons-plans"/);
 for(const term of ['appendPath("api").appendPath("pass").appendPath(code)','connection.instanceFollowRedirects=false','connection.useCaches=false','connection.setRequestProperty("Cache-Control","no-store")','p.getString("passCode")==code','SecureFlagPolicy.SecureOn','delay(30000)','Lifecycle.Event.ON_PAUSE'])assert.ok(p.includes(term),term);
 assert.doesNotMatch(p,/SharedPreferences|FileOutputStream|Authorization|access_token|setRequestProperty\("Cookie"/);
 assert.match(read(k+"NativePublicPages.kt"),/NativePublicPassContract.code\(it\)!=null/);
 assert.match(read(k+"AlphaNativeShell.kt"),/NativePublicPassScreen\(nativePublicRoute/);
});

test("B6 native detail only allows exact Event and Community routes and explicit membership/publication",()=>{
 const n=read(k+"NativeB6CatalogScreen.kt"),a=read(k+"MainActivity.kt"),w=read("components/NativeB6CatalogPreview.tsx");
 for(const term of ['fun communityDetail','fun eventDetail','route!="/events/create"','data.membership=="NONE"','data.membership=="MEMBER"','value.length<=4000','confirm=true'])assert.ok(n.includes(term),term);
 assert.match(a,/NativeB6CatalogContract.acceptsRoute\(route\)/);
 assert.match(w,/item.id!==detail.id\|\|item.status!=="PUBLISHED"/);
 assert.match(w,/p.communityId!==detail.id\|\|p.status!=="PUBLISHED"/);
 assert.match(w,/item.membershipRole==="BANNED"/);
 assert.match(w,/inFlight.current\|\|uncertain.current/);
 assert.match(w,/snapshot.membership!=="NONE"/);
 assert.match(w,/snapshot.membership!=="MEMBER"/);
 assert.match(w,/fetch\("\/api\/community\/"\+detail.id\+\(join\?"\/membership":"\/posts"\)/);
 assert.equal((w.match(/method:"POST"/g)||[]).length,1);
 assert.match(w,/uncertain.current=true/);
 assert.match(read("app/communities/[id]/page.tsx"),/onCommunityChanged=\{\(\)=>setReloadVersion/);
 assert.match(read("app/events/[id]/page.tsx"),/NativeB6CatalogPreview route=/);
 assert.match(read(k+"AlphaNativeNavigation.kt"),/NativeB6CatalogContract.acceptsRoute\(route\)/);
});

test("B6 third wave confines native social mutations to known rows, and event draft never submits",()=>{
 const n=read(k+"NativeB6Actions.kt"),w=read("components/native-b6-actions.ts"),p=read("components/NativeB6CatalogPreview.tsx");
 for(const term of ['row.category=="POST"','data.membership=="MEMBER"','row.category=="AVAILABLE"','data.rows.firstOrNull','Confirmer le signalement','Confirmer le commentaire'])assert.ok(n.includes(term),term);
 for(const term of ['"/api/mobility/program-applications"','"/api/community/"','"/api/bon-plans/"','base+"/reactions"','base+"/comments"','base+"/report"','base+"/interactions"','confirmed.mobilityRequestId===req.requestId','confirmed.status==="PENDING"'])assert.ok(w.includes(term),term);
 assert.match(p,/socialRequest\(route,msg.value,snapshot,mobilityRequestId\)/);
 assert.match(p,/sendSocial\(req,fresh.access_token\)/);
 assert.match(p,/close\(\);onEventDraft\(draft\);return;/);
 assert.match(read("app/events/create/page.tsx"),/rightsAccepted:false,safetyAccepted:false/);
 assert.doesNotMatch(w,/fetch\("\/api\/events"|method:"PATCH"/);
 assert.equal((w.match(/method:"POST"/g)||[]).length,1);
});
test("B6 Mobility native views use owner-checked GET and an expiring QR from canonical passUrl",()=>{
 const w=read("components/native-b6-actions.ts"),p=read("components/NativeB6CatalogPreview.tsx"),n=read(k+"NativeB6CatalogScreen.kt");
 for(const term of ['"/api/mobility/request?requestId="','request.id!==requestId','"/api/mobility/programs"','"/api/mobility/pass"','QRCode.create(passUrl(p.passCode)','p.passUsages>0','request.recruiterGuaranteed===true','Number(request.eligibilityThresholdPercent)===50'])assert.ok(w.includes(term),term);
 assert.match(p,/route===mobilityPrefix\+"pass"\?30000:120000/);
 assert.match(n,/route.endsWith\("\/talent\/pass"\)&&allowed/);
 assert.match(n,/NativeB6Qr\(it\)/);
 for(const sub of ["status","programs","pass"])assert.ok(read("app/bons-plans/mobility/talent/"+sub+"/page.tsx").includes('NativeB6CatalogPreview route="/bons-plans/mobility/talent/'+sub+'"'));
 assert.doesNotMatch(w,/localStorage.setItem|sessionStorage|\/api\/mobility\/partner\/validate/);
});

test("B6 Mobility estimate and request preserve canonical pricing, verified offer and secure canonical submission",()=>{
 const n=read(k+"NativeB6MobilityForm.kt"),p=read("components/NativeB6CatalogPreview.tsx"),w=read("components/native-b6-actions.ts"),request=read("app/bons-plans/mobility/talent/request/page.tsx");
 for(const term of ['appendPath("estimate")','conn.instanceFollowRedirects=false','conn.useCaches=false','conn.requestMethod="GET"','parseEstimate(body)','data.rows.count{it.category=="OFFER"}==1'])assert.ok(n.includes(term),term);
 assert.match(w,/fetch\("\/api\/matches\/last-accepted",opts\)/);
 assert.match(p,/close\(\);onMobilityDraft\(draft,applicationId\);return;/);
 assert.match(request,/application\?\.id!==applicationId/);
 assert.match(request,/finishMobilityAttempt\(owner,requestId,true\)/);
 assert.match(request,/submitNativeMobilityRequest\(draft,application.id,requestId,token,current\)/);
 assert.doesNotMatch(request,/localStorage|sessionStorage/);
 assert.match(read("lib/mobility-client-session.ts"),/scope!==owner/);
 assert.doesNotMatch(n,/Authorization|requestMethod="POST"|SharedPreferences/);
 assert.match(read("app/bons-plans/mobility/page.tsx"),/NativeB6CatalogPreview route="\/bons-plans\/mobility"/);
});

test("B6 provider native flow uses verified provider roles and existing assignment RPC endpoints only",()=>{
 const n=read(k+"NativeB6ProviderActions.kt"),a=read(k+"AlphaNativeNavigation.kt"),w=read("components/native-b6-provider.ts"),p=read("components/NativeB6CatalogPreview.tsx");
 for(const term of ['provider.kycStatus!=="VERIFIED"','provider.status!=="ACTIVE"','role==="FINANCE"?"FINANCING":role','/api/mobility/partner/assignments','status==="IN_PROGRESS"','data.assignments.some'])assert.ok(w.includes(term),term);
 assert.match(n,/!data.route.endsWith\("\/validations"\)/);
 assert.match(a,/NativeB6ProviderContract.navigationRole\(route,state\?\.role\?\.removePrefix\("mobility-"\)\)/);
 assert.match(a,/state\?\.role=="mobility-"\+data.providerRole/);
 assert.match(p,/sendProviderAction\(req,fresh.access_token\)/);
 assert.doesNotMatch(w,/\/api\/mobility\/partner\/validate|localStorage|sessionStorage/);
 assert.match(read("components/mobility/PartnerAssignments.tsx"),/providerRoute\(pathname\)&&<NativeB6CatalogPreview/);
});

test("B6 provider workspace has exact role navigation, scoped reports and explicit existing service publication",()=>{
 const n=read(k+"NativeB6ProviderActions.kt"),s=read(k+"NativeB6CatalogScreen.kt"),p=read("components/NativeB6CatalogPreview.tsx"),w=read("components/native-b6-provider.ts");
 const detailExpression=s.split("\n").find(line=>line.includes("val detail=")&&line.includes("NativeB6ProviderContract.workspaceRoutes"))||"";for(const clause of ["communityDetail(route)","eventDetail(route)","route in NativeB6ProviderContract.routes","route in NativeB6ProviderContract.workspaceRoutes","route in workspaceRoutes"])assert.ok(detailExpression.includes(clause),clause);
 assert.match(s,/NativeB6ProviderContract.validWorkspace\(route,it,rows\)/);
 assert.match(n,/it.href in workspaceLinks\(role\)/);
 assert.match(w,/!ids.has\(x.id\)/);
 assert.match(w,/providerServiceDraft/);
 assert.match(w,/fetch\("\/api\/mobility\/partner\/services",\{method:"POST"/);
 assert.match(p,/publishProviderService\(route,draft,fresh.access_token\)/);
 assert.match(read(k+"MainActivity.kt"),/matchesB6ProviderSnapshot\(b6Snapshot\)/);
 assert.match(n,/Confirmer la publication de ce service/);
 assert.match(read("app/bons-plans/mobility/partner/layout.tsx"),/kycStatus === "VERIFIED"/);
});

test("B6 workspace uses owner and role bound bridge, exact referral copy and institution scope",()=>{
 const w=read("components/native-b6-workspaces.ts"),p=read("components/NativeB6CatalogPreview.tsx"),n=read(k+"NativeB6CatalogScreen.kt"),a=read(k+"AlphaNativeNavigation.kt");
 assert.ok(w.includes("/api/partner/native-referral"));assert.ok(w.includes("/api/institution/overview"));
 assert.ok(w.includes("institutionId&&id!==institutionId"));assert.ok(p.includes("fetchWorkspaceCatalog(route,opts,lang,institutionId,paymentPage,payoutNotice)"));
 assert.ok(n.includes("copyReferral"));assert.ok(a.includes('state?.role=="partner"'));assert.ok(a.includes('state?.role=="institution"'));
 assert.ok(read(k+"MainActivity.kt").includes('if(action=="copyReferral")'));
 assert.ok(read("components/InstitutionNativeOverview.tsx").includes("institutionId={data.institution.id}"));
 const route=read("app/api/partner/native-referral/route.ts");
 assert.ok(route.includes('.eq("partnerId",profile.id)'));assert.ok(route.includes('review.data?.status==="SUBMITTED"?"SUBMITTED"'));
 assert.doesNotMatch(route,/identityFront|documentContent|access_token/);assert.ok(route.includes('if(view==="/partner/profile"||view==="/partner/payment"){'));assert.ok(route.includes('.select("payoutProvider,payoutPhone").eq("id",profile.id).eq("userId",actor.data.id)'));
});

test("B6 scoped native login keeps server authority and isolated routes",()=>{
 const n=read(k+"NativeLoginScreen.kt"),h=read("components/useScopedNativeLogin.ts"),p=read("app/partner/login/page.tsx"),i=read("app/institution/login/page.tsx");
 assert.ok(n.includes('setOf("/partner/login","/institution/login")'));assert.ok(h.includes("location.pathname===route"));assert.ok(h.includes("d.nonce!==n"));
 assert.ok(p.includes('provider?.status!=="ACTIVE"'));assert.ok(p.includes('provider?.kycStatus!=="VERIFIED"'));assert.ok(p.includes('useScopedNativeLogin("/partner/login",authenticate)'));
 assert.ok(i.includes('useScopedNativeLogin("/institution/login",authenticate)'));assert.ok(i.includes("/api/institution/overview"));assert.ok(i.includes("/api/institution/auth/login"));
});

test("B6 native payout edit uses owner-scoped canonical PUT with explicit confirmation",()=>{
 const w=read("components/native-b6-workspaces.ts"),p=read("components/NativeB6CatalogPreview.tsx"),n=read(k+"NativeB6ResidualForms.kt"),api=read("app/api/partner/profile/route.ts");
 assert.ok(w.includes('fetch("/api/partner/profile",{method:"PUT"'));assert.ok(p.includes('saveNativePayout(d,fresh.access_token)'));assert.ok(n.includes('onAction("payoutSave",raw)'));assert.ok(api.includes('.eq("authUserId",authUser.id)'));assert.ok(api.includes('.eq("userId",actor.data.id)'));assert.ok(api.includes('return NextResponse.json({ok:true,payoutProvider:updated.data.payoutProvider}'));
});

test("B6 institution native selection revalidates exact server scope; share is explicit",()=>{
 const w=read("components/native-b6-workspaces.ts"),p=read("components/NativeB6CatalogPreview.tsx"),n=read(k+"NativeB6CatalogScreen.kt"),a=read(k+"MainActivity.kt");
 assert.ok(w.includes('"INSTITUTION_SELECT"'));assert.ok(p.includes('fetchWorkspaceCatalog("/institution"'));assert.ok(p.includes('onInstitutionSelect?.(selected)'));assert.ok(n.includes('it.id=="institution-"+value'));assert.ok(n.includes('onAction("institutionLogout","")'));assert.ok(a.includes('if(action=="shareReferral")'));assert.ok(a.includes('Intent.createChooser(Intent(Intent.ACTION_SEND)'));
});

test("B6 campus native pagination rechecks owner and restricts adjacent navigation",()=>{
 const w=read("components/NativeB6CatalogPreview.tsx"),n=read(k+"NativeB6CatalogScreen.kt");
 assert.ok(w.includes('msg.action==="campusPage"'));assert.ok(w.includes("void open(next)"));assert.ok(n.includes("campusPageAction"));assert.ok(n.includes("current.hasNext"));
});

test("B6 comment reader is route, snapshot and session bound",()=>{
 const w=read("components/NativeB6CatalogPreview.tsx"),n=read(k+"NativeB6CatalogScreen.kt"),h=read("components/native-b6-comments.ts");
 assert.ok(w.includes('snapshot.commentThread=await fetchCommentThread'));assert.ok(w.includes('msg.action==="commentsBack"'));assert.ok(n.includes('data.commentThread!=null'));assert.ok(h.includes('row[target.field]!==id'));
});

test("B6 device inputs are restricted to exact trusted BA and payment routes",()=>{
 const a=read(k+"MainActivity.kt"),h=read(k+"NativeB6DeviceInputs.kt"),manifest=read("apps/android/app/src/main/AndroidManifest.xml");
 assert.ok(a.includes("onGeolocationPermissionsShowPrompt"));assert.ok(a.includes("p.callback.invoke(p.origin,allowed,false)"));assert.ok(a.includes("Intent.EXTRA_MIME_TYPES"));assert.ok(a.includes("expectedUrl!=webView.url"));assert.ok(h.includes('"/partner/onboarding","/partner/kyc"'));assert.ok(manifest.includes("ACCESS_FINE_LOCATION"));assert.ok(!manifest.includes("ACCESS_BACKGROUND_LOCATION"));
});


test("Scoped login native-by-default preserves both conditional links and canonical auth",()=>{
 const h=read("components/useScopedNativeLogin.ts"),n=read(k+"NativeLoginScreen.kt"),a=read(k+"MainActivity.kt");
 assert.ok(h.includes("if(!autoOpened.current){autoOpened.current=true;open();}"));
 assert.ok(h.includes('recovery:route==="/partner/login"||JOBLY_IDENTITY_V2||MANAGED_ACTIVATION_ENABLED'));
 assert.ok(h.includes("activation:MANAGED_ACTIVATION_ENABLED"));
 assert.ok(n.includes('onScopedAction("activation")'));assert.ok(n.includes('onScopedAction("recovery")'));
 assert.ok(a.includes("NativeLoginContract.scopedDestination(state,action)"));assert.ok(a.includes("channel.url!=webView.url"));
 assert.ok(n.includes('state.busy || state.route !in setOf("/partner/login","/institution/login")'));
});


test("Native identity routes open by default with bilingual UI and feature gate",()=>{const a=read("app/auth/activation/page.tsx"),r=read("app/auth/recovery/page.tsx"),n=read(k+"NativeActivationScreen.kt"),s=read(k+"NativeRecoveryScreen.kt"),m=read(k+"MainActivity.kt");for(const f of [a,r]){assert.ok(f.includes("nativeOpened.current"));assert.ok(f.includes('localStorage.getItem("jobly-lang")'));}for(const f of [n,s]){assert.ok(f.includes("NativeIdentityLanguageControl(language,changeLanguage,!busy)"));assert.ok(f.includes("if (busy || !presentation.enabled) return"));}assert.ok(s.includes("onLegacyRecovery"));assert.ok(s.includes("VisualTransformation.None"));assert.ok(m.includes("NativeIdentityPresentation.parse(message.data)"));});


test("B6 payout prefill and paginated commission history remain scoped and read only",()=>{const a=read("app/api/partner/native-referral/route.ts"),w=read("components/native-b6-workspaces.ts"),p=read("components/NativeB6CatalogPreview.tsx"),n=read(k+"NativeB6CatalogScreen.kt"),f=read(k+"NativeB6ResidualForms.kt");assert.ok(a.includes('.eq("partnerId",profile.id)'));assert.ok(a.includes('readNativeCommissionLedger'));assert.ok(a.includes('.range(start,end)'));assert.ok(a.includes('if(view==="/partner/settings")return reply({route:view,kyc,payout})'));assert.ok(w.includes("payload.history.length>50"));assert.ok(p.includes('void open(campusRequest,undefined,paymentPage,success,true,owner)'));assert.ok(n.includes('"commissionPage"->data.route=="/partner/payment"'));assert.ok(f.includes('details?.phone.orEmpty()'));assert.ok(f.includes('details?.provider.orEmpty()'));});

 test("B6 native payout success refreshes the canonical read and synchronizes legacy fields",()=>{const p=read("components/NativeB6CatalogPreview.tsx");assert.ok(p.includes("confirmed?.user.id!==owner"));assert.ok(p.includes("onPayoutSaved?.(d)"));assert.ok(p.includes("autoOpened.current=route;setBusy(true)"));assert.ok(p.includes("needsShell&&!standaloneReady"));assert.ok(read("app/partner/profile/page.tsx").includes("onPayoutSaved={d=>"));});


test("Native job detail offers only explicit canonical owner-revalidated actions",()=>{const d=read("app/jobs/[id]/page.tsx"),n=read(k+"NativeJobDetailScreen.kt"),m=read(k+"MainActivity.kt");assert.ok(d.includes("fresh?.data.session?.user.id!==owner"));assert.ok(d.includes('if(reply.action==="detailApply")await apply()'));assert.ok(d.includes('else if(reply.action==="detailFavorite")toggleFavorite()'));assert.ok(n.includes('data.canApply&&data.offer.expired!=true'));assert.ok(m.includes('NativeJobDetailContract.permits(nativeJobDetail?:return,action)'));});

 test("B6 referral preserves actual KYC status and does not pretend to scan email",()=>{const api=read("app/api/partner/native-referral/route.ts"),w=read("components/PartnerWorkspace.tsx"),n=read(k+"NativePartnerReferralScreen.kt"),c=read(k+"NativeB6CatalogScreen.kt");assert.ok(api.includes('scanAvailable:false'));assert.ok(api.includes('.eq("partnerId",partner.data.id)'));assert.doesNotMatch(w,/detectReferralByEmail\(/);assert.ok(n.includes("Scanner indisponible"));assert.ok(c.includes('require(allowed&&route=="/partner/referral")'));});

 test("Native ecosystem supports all six locales and defers opening until effect survives cleanup",()=>{const n=read(k+"NativeEcosystemScreen.kt"),w=read("components/EcosystemSelector.tsx");assert.ok(n.includes('listOf("fr","en","ar","pt","es","sw")'));assert.ok(n.includes("LayoutDirection.Rtl"));assert.ok(w.includes("window.clearTimeout(timer)"));assert.ok(w.includes("document.documentElement.lang"));});

 test("B6 common automatic presentation is one-shot and retains exact route and owner gates",()=>{const p=read("components/NativeB6CatalogPreview.tsx");assert.ok(p.includes("autoOpened.current===route"));assert.ok(p.includes("location.pathname!==route||location.search||location.hash"));assert.ok(p.includes("needsShell&&!standaloneReady"));assert.ok(p.includes("fresh?.user.id!==owner"));assert.ok(p.includes('window.removeEventListener("online",attempt)'));assert.ok(read(k+"AlphaNativeShell.kt").includes('securePolicy=SecureFlagPolicy.SecureOn'));});

 test("Native Mobility Pass has distinct states, refresh and no QR on failure",()=>{const w=read("components/native-b6-actions.ts"),p=read("components/NativeB6CatalogPreview.tsx"),n=read(k+"NativeB6CatalogScreen.kt");assert.ok(w.includes('result.passState="UNAVAILABLE";delete result.qr;delete result.passCode'));assert.ok(w.includes('result.passState="EXHAUSTED"'));assert.ok(n.includes('require(passCode!=null&&passUsages!=null&&passUsages>0&&qr!=null)'));assert.ok(n.includes('"passRefresh"->data.route=="/bons-plans/mobility/talent/pass"'));assert.ok(p.includes('msg.action==="passRefresh"&&route===mobilityPrefix+"pass"'));});

 test("B6 confirmed mutations reopen with authoritative read, never retry uncertain writes",()=>{const p=read("components/NativeB6CatalogPreview.tsx"),n=read(k+"NativeB6CatalogScreen.kt");assert.ok(p.includes("expectedOwner&&session.user.id!==expectedOwner"));assert.ok(p.includes("void open(campusRequest,undefined,paymentPage,message,true,owner)"));assert.ok(p.includes("uncertain.current=true"));assert.ok(n.includes('"catalogRefresh"->acceptsRoute(data.route)'));assert.ok(n.includes("data.actionNotice?.let"));});

 test("Pass expiry erases credential and retains native explicit revalidation",()=>{const m=read(k+"MainActivity.kt"),p=read("components/NativeB6CatalogPreview.tsx"),w=read("app/bons-plans/mobility/talent/pass/page.tsx");assert.ok(m.includes('current.copy(allowed=false,qr=null,passCode=null,passUsages=null,passState="STALE")'));assert.ok(p.includes('expiresAt<=Date.now()&&!(route===mobilityPrefix+"pass"&&msg.action==="passRefresh"'));assert.ok(w.includes("window.clearTimeout(expiry)"));assert.ok(w.includes("Date.now()-started>=30000"));});

 test("Native recovery clears focus and resets scrolling across confirmed stages; instrumentation waits for real transitions",()=>{const s=read(k+"NativeRecoveryScreen.kt"),i=read("apps/android/app/src/androidTest/java/com/jobly/android/NativeRecoveryFlowTest.kt");assert.ok(s.includes("focusManager.clearFocus(force = true)"));assert.ok(s.includes("keyboard?.hide()"));assert.ok(s.includes("key(stage) { rememberScrollState() }"));assert.ok(s.includes('.testTag("recovery-code")'));assert.ok(i.includes('awaitTag("recovery-stage-verify")'));assert.ok(i.includes("unconfirmedRequestCannotOpenVerification"));assert.ok(i.includes("delay(150)"));assert.ok(i.includes('assertEquals(listOf("request","verify","verify","reset","reset"), actions)'));});

 test("Native provider lists paginate and prevent uncertain mutation replay",()=>{const p=read("components/NativeB6CatalogPreview.tsx"),n=read(k+"NativeB6CatalogScreen.kt"),w=read("components/native-b6-provider.ts");assert.ok(p.includes("fetchProviderCatalog(route,opts,providerPage,providerOnboarding)"));assert.ok(p.includes("owner,next,providerWriteLocked"));assert.ok(n.includes("NativeProviderPage(page.toInt(),prev,next)"));assert.ok(n.includes('!data.providerWriteLocked&&NativeB6ProviderContract.permits'));assert.ok(w.includes("?nativePage="));assert.ok(w.includes("parsePage(payload,page"));});

 test("Ten target B6 routes have a native safe read error state and verified pagination",()=>{const p=read("components/NativeB6CatalogPreview.tsx"),n=read(k+"NativeB6CatalogScreen.kt"),a=read("app/api/mobility/programs/route.ts");assert.ok(p.includes("loadFailure:true"));assert.ok(n.includes('if(data.loadFailure)value.isEmpty()&&action in setOf("catalogRefresh","web")'));assert.ok(a.includes('.not("code","ilike","%DEMO%")'));assert.ok(n.includes('"providerBack"->completeB6Route'));});

 test("B6 target expiry removes prior rows and locks uncertain profile and program writes",()=>{const a=read(k+"MainActivity.kt"),n=read(k+"NativeB6CatalogScreen.kt"),p=read("components/NativeB6CatalogPreview.tsx");assert.ok(a.includes("providerWriteLocked=current.providerWriteLocked,loadFailure=true"));assert.ok(n.includes('"payoutSave"->!data.providerWriteLocked'));assert.ok(n.includes('"social"->!data.providerWriteLocked'));assert.ok(p.includes('if(providerWriteLocked&&completeB6Route(route))snapshot.providerWriteLocked=true'));});

 test("B6 ten-route native loading uses same nonce and owner, no action grant",()=>{const a=read(k+"MainActivity.kt"),n=read(k+"NativeB6CatalogScreen.kt"),p=read("components/NativeB6CatalogPreview.tsx");assert.ok(a.includes("!previous.loading||!NativeB6CatalogContract.completeB6Route(route)"));assert.ok(a.includes("next.loading||!alphaNavigation.matchesB6ProviderSnapshot(next)"));assert.ok(n.includes('if(data.loading)value.isEmpty()&&action=="web"'));assert.ok(p.includes('type:loadingSent?"update":"open"'));assert.ok(p.includes("handshakeRetries.current<2"));});

 test("Ten B6 target routes preserve offline denial and role-scoped native navigation",()=>{const p=read("components/NativeB6CatalogPreview.tsx"),n=read(k+"NativeB6CatalogScreen.kt");assert.ok(p.includes('offlineAtStart&&completeB6Route(route)'));assert.ok(p.includes('if(!connected||!navigator.onLine)return'));assert.ok(n.includes('"providerNavigate"->data.allowed'));assert.ok(n.includes('"referralNavigate"->data.allowed'));});

 test("Provider navigation revalidates current category, status and KYC before every role-scoped target",async()=>{const {providerNavigationAllowed:allowed}=await import("../components/native-b6-provider.ts");const p="/bons-plans/mobility/partner/",active={providerType:"TRANSPORT",status:"ACTIVE",kycStatus:"VERIFIED"};assert.equal(allowed(p+"dashboard",p+"trajets","TRANSPORT",active),true);assert.equal(allowed(p+"trajets",p+"rapports","TRANSPORT",active),true);assert.equal(allowed(p+"dashboard",p+"financements","TRANSPORT",active),false);assert.equal(allowed(p+"dashboard",p+"dashboard","TRANSPORT",active),false);assert.equal(allowed(p+"dashboard","/admin","TRANSPORT",active),false);assert.equal(allowed(p+"financements",p+"dashboard","TRANSPORT",active),false);for(const value of [null,{...active,status:"SUSPENDED"},{...active,kycStatus:"PENDING"},{...active,providerType:"FINANCE"}])assert.equal(allowed(p+"dashboard",p+"trajets","TRANSPORT",value),false);const bridge=read("components/NativeB6CatalogPreview.tsx");assert.equal((bridge.match(/await verifyProviderNavigation\(/g)||[]).length,2);});

 test("Ten residual B6 screens use the same owner-bound native loading, expiry and recovery gate without registry promotion",()=>{const web=read("components/NativeB6CatalogPreview.tsx"),android=read(k+"NativeB6CatalogScreen.kt");const targets=["/bons-plans/mobility","/bons-plans/mobility/partner/dashboard","/bons-plans/mobility/talent/request","/bons-plans/mobility/talent/status","/partner/settings","/partner","/partner/payment","/partner/kyc","/partner/onboarding","/institution/mobility"];for(const route of targets){assert.ok(web.split("\n").find(l=>l.includes("const b6ResidualStateRoutes=")).includes(JSON.stringify(route)));assert.ok(android.split("\n").find(l=>l.includes("private val b6ResidualStateRoutes=")).includes(JSON.stringify(route)));assert.notEqual(inventory.pages.find(p=>p.route===route).android,"COMPOSE_CODED_PENDING_QUALIFICATION");}assert.ok(web.includes("paymentPage,message,true,owner,1,true"));assert.ok(web.includes("page,undefined,true,owner,1,providerWriteLocked"));assert.ok(android.includes('"mobilityDraft"->!data.providerWriteLocked'));});
 test("Mobility status retains real repayment amounts, contractual dates and final installment difference",()=>{const s=read("components/native-b6-actions.ts");assert.ok(s.includes('total-amount*(count-1)'));assert.ok(s.includes('start<count;start+=12'));assert.ok(s.includes('Dates contractuelles à confirmer'));assert.ok(s.includes('throw Error("repayment schema")'));assert.ok(s.includes('request.eligibilityReason'));});

 test("Commission ledger crosses 1000 rows without incomplete totals and rejects duplicate or changed counts",async()=>{const {readNativeCommissionLedger:read}=await import("../lib/native-partner-commission-ledger.ts");const data=Array.from({length:1251},(_,i)=>({id:"c-"+i,event:"Fixture",createdAt:"2026-01-01T00:00:00Z",status:i%3===0?"PAID":i%3===1?"PAYABLE":"PENDING",amount:10,currency:"XAF"}));const load=async(start,end)=>({data:data.slice(start,end+1),count:data.length,error:null});const result=await read(load,25);assert.equal(result.total,1251);assert.equal(result.history.length,50);assert.equal(result.history[0].id,"c-1200");assert.equal(result.hasNext,true);assert.equal(result.totals.paid+result.totals.payable+result.totals.pending,12510);assert.equal((await read(load,26)).history.length,1);await assert.rejects(read(async(start,end)=>({...await load(start,end),count:start===0?1251:1250})));await assert.rejects(read(async(start,end)=>({...await load(start,end),data:data.slice(0,Math.min(500,data.length-start))})));});
 test("Community direct access uses exact active id rather than first catalogue page",()=>{const api=read("app/api/community/route.ts"),web=read("app/communities/[id]/page.tsx"),native=read("components/NativeB6CatalogPreview.tsx");assert.ok(api.includes('query.eq("id",exactId)'));assert.ok(api.includes('.eq("status", "ACTIVE")'));assert.ok(api.includes('getCommunityAccess(request)'));assert.ok(web.includes('"/api/community?id="+encodeURIComponent(String(params.id))'));assert.ok(native.includes('"/api/community?id="+encodeURIComponent(detail.id)'));});

 test("B4 Career CTA routes reuse canonical surface destinations and close native private snapshots offline",()=>{const p=read("components/career/CareerSurface.tsx"),n=read(k+"NativeCareerProjectionScreen.kt"),a=read(k+"MainActivity.kt");assert.ok(p.includes('msg.action==="primaryCta"?cta.primary:msg.action==="secondaryCta"?cta.secondary'));assert.ok(p.includes('navigator.onLine&&location.pathname+location.search===route&&!location.hash'));assert.ok(p.includes('window.addEventListener("offline",clear)'));assert.ok(n.includes('onAction("primaryCta")'));assert.ok(n.includes('onAction("secondaryCta")'));assert.ok(a.includes('action !in NativeCareerProjectionContract.ctaActions'));});

 test("Native Mobility submits explicitly with owner-scoped reconciliation and no automatic POST replay",()=>{const w=read("components/native-mobility-submission.ts"),p=read("components/NativeB6CatalogPreview.tsx"),m=read("lib/mobility-client-session.ts"),api=read("app/api/mobility/request/route.ts"),n=read(k+"NativeB6MobilityForm.kt"),c=read(k+"NativeB6CatalogScreen.kt");assert.ok(n.includes('onAction("mobilitySubmit",value)'));assert.ok(c.includes('"mobilitySubmit"->!data.providerWriteLocked'));assert.ok(p.includes('beginMobilityAttempt(owner,{id:requestId,applicationId})'));assert.ok(w.includes('request.salarySource==="RECRUITER_OFFER"'));assert.ok(w.includes('categories.has("INSTALLATION")'));assert.ok(api.includes('nativeRequestId ?? crypto.randomUUID()'));assert.ok(api.includes('requestError?.code==="23505"'));assert.ok(w.includes('r.status!==201&&r.status!==409'));assert.ok(w.includes('if(before!=="absent")'));assert.doesNotMatch(m,/localStorage|sessionStorage/);assert.doesNotMatch(w,/localStorage|sessionStorage/);assert.ok(m.includes('scope!==owner'));assert.ok(api.includes('.eq("userId",user.id)'));assert.equal((w.match(/method:"POST"/g)||[]).length,1);});

 test("Partner settings bind native appearance, locale, password and confirmed logout to canonical account controls",()=>{const p=read("components/NativeB6CatalogPreview.tsx"),n=read(k+"NativeB6CatalogScreen.kt");for(const action of ["partnerTheme","partnerLanguage","partnerPassword","partnerLogout"]){assert.ok(p.includes(action));assert.ok(n.includes(action));}assert.ok(p.includes('setThemeMode(msg.value as "light"|"dark"|"system")'));assert.ok(p.includes('setLang(msg.value as "fr"|"en")'));assert.ok(p.includes('router.push("/auth/reset-password")'));assert.ok(p.includes('signOutJoblyAccount()'));assert.ok(read("lib/account-session-client.ts").includes('getSupabaseClient().auth.signOut()'));});
 test("Four Career views open automatically only after the owner-scoped native shell handshake",()=>{const p=read("components/career/CareerSurface.tsx");assert.ok(p.includes('document.documentElement.dataset.joblyNativeTabs!=="true"'));assert.ok(p.includes('autoOpened.current=key;void openNativeProjection()'));assert.ok(p.includes('observer.disconnect()'));});

test("Mobility shared transport: deterministic submission, exact owner readback, conflicts and no replay",async()=>{
 const {stripTypeScriptTypes}=await import("node:module"),{runInNewContext}=await import("node:vm"),{webcrypto}=await import("node:crypto");
 const module={exports:{}},calls=[];let dossier=null,postStatus=201,ownerCurrent=true;
 const draft={depart:"YAOUNDE",arrivee:"DOUALA",housing:"CHAMBRE"},cities={YAOUNDE:{name:"Yaoundé"},DOUALA:{name:"Douala"}};
 const response=(status,body)=>({status,ok:status>=200&&status<300,json:async()=>body});
 const fetch=async(url,opts)=>{calls.push({url,method:opts.method||"GET"});if(url.includes("?requestId="))return dossier?response(200,dossier):response(404,{});if(url==="/api/matches/last-accepted")return response(200,{application:{id:"app-1",recruiterJobId:"job-1"}});if(url==="/api/mobility/request"&&opts.method==="POST"){const body=JSON.parse(opts.body);dossier={request:{id:body.requestId,applicationId:"app-1",salarySource:"RECRUITER_OFFER",departCity:"Yaoundé",arriveeCity:"Douala",housingType:"CHAMBRE"},costs:["TRANSPORT","HOUSING","INSTALLATION"].map(category=>({category})),decision:{id:"d-1"}};return response(postStatus,{request:{id:body.requestId}});}throw Error("unexpected request");};
 const source=stripTypeScriptTypes(read("components/native-mobility-submission.ts")).replace(/^import\s*\{\s*CAMEROON_CITIES\s*\}\s*from\s*"@\/lib\/cities";/m,"").replace(/\bexport\s+(?=(?:async\s+)?function\s)/g,"");
 assert.doesNotMatch(source,/^\s*(?:import|export)\s/m);
 runInNewContext(source+"\nmodule.exports={mobilitySubmissionId,submitNativeMobilityRequest};",{module,fetch,crypto:webcrypto,TextEncoder,CAMEROON_CITIES:cities});
 const {mobilitySubmissionId,submitNativeMobilityRequest}=module.exports;
 const id=await mobilitySubmissionId("owner-1","app-1",draft);
 assert.match(id,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
 assert.equal(id,await mobilitySubmissionId("owner-1","app-1",draft));assert.notEqual(id,await mobilitySubmissionId("owner-2","app-1",draft));assert.notEqual(id,await mobilitySubmissionId("owner-1","app-1",{...draft,housing:"STUDIO"}));
 const submit=()=>submitNativeMobilityRequest(draft,"app-1",id,"fixture",async()=>ownerCurrent);
 assert.equal((await submit()).state,"confirmed");assert.equal(calls.filter(x=>x.method==="POST").length,1);
 assert.equal((await submit()).state,"confirmed");assert.equal(calls.filter(x=>x.method==="POST").length,1);
 dossier.decision=null;assert.equal((await submit()).state,"uncertain");assert.equal(calls.filter(x=>x.method==="POST").length,1);
 dossier=null;postStatus=409;assert.equal((await submit()).state,"confirmed");assert.equal(calls.filter(x=>x.method==="POST").length,2);
 dossier.request.housingType="STUDIO";assert.equal((await submit()).state,"uncertain");assert.equal(calls.filter(x=>x.method==="POST").length,2);
 ownerCurrent=false;assert.equal((await submit()).state,"refused");assert.equal(calls.filter(x=>x.method==="POST").length,2);
});
test("Mobility session memory isolates account changes and recovers only via owner-authenticated server",async()=>{
 const {stripTypeScriptTypes}=await import("node:module"),{runInNewContext}=await import("node:vm"),module={exports:{}},calls=[];
 const source=stripTypeScriptTypes(read("lib/mobility-client-session.ts")).replace(/\bexport\s+(?=(?:async\s+)?function\s)/g,"");
 assert.doesNotMatch(source,/^\s*(?:import|export)\s/m);
 runInNewContext(source+"\nmodule.exports={beginMobilityAttempt,pendingMobilityAttempt,finishMobilityAttempt,resolveMobilityRequestId,clearMobilitySession};",{module,fetch:async(url,opts)=>{calls.push({url,opts});return {ok:true,status:200,json:async()=>({request:{id:"server-owned"}})};}});
 const m=module.exports,opts={headers:{Authorization:"Bearer fixture"}};
 assert.equal(m.beginMobilityAttempt("a",{id:"id-a",applicationId:"app-a"}),true);assert.equal(m.beginMobilityAttempt("a",{id:"id-b",applicationId:"app-b"}),false);m.finishMobilityAttempt("a","id-a",true);assert.equal(await m.resolveMobilityRequestId("a",opts),"id-a");assert.equal(calls.length,0);
 assert.equal(m.pendingMobilityAttempt("b"),null);assert.equal(await m.resolveMobilityRequestId("b",opts),"server-owned");assert.equal(calls[0].url,"/api/mobility/request?current=1");assert.equal(calls[0].opts.cache,"no-store");assert.equal(calls[0].opts.redirect,"error");
 m.clearMobilitySession();assert.equal(await m.resolveMobilityRequestId("a",opts),"server-owned");
});

test("Pass 1 native CV draft preview/export is explicit and local, not official document or network",()=>{const n=read(k+"NativeCvLocalPreview.kt"),hub=read(k+"NativeJobDetailScreen.kt");assert.match(n,/ActivityResultContracts.CreateDocument\("application\/pdf"\)/);assert.match(n,/NativeCvHubContract.draft/);assert.match(n,/SecureFlagPolicy.SecureOn/);assert.match(n,/require\(uri.scheme=="content"\)/);assert.doesNotMatch(n,/HttpURLConnection|SharedPreferences|WebView|fetch\(/);assert.match(hub,/native-cv-local-preview/);assert.match(hub,/send\("cvEditSave"\)/);assert.match(hub,/send\("cvEditPreview"\)/);});

test("Android event receipt is collected natively, scoped to exact payment, and read back before success",()=>{const n=read(k+"NativePaymentProof.kt"),c=read(k+"NativeB6CatalogScreen.kt"),a=read(k+"MainActivity.kt"),b=read("components/NativeB6CatalogPreview.tsx"),w=read("components/native-android-payment-proof.ts");assert.match(n,/ActivityResultContracts.OpenDocument/);assert.match(n,/MAX_BYTES=10\*1024\*1024/);assert.match(c,/paymentRoute\(data.route\)&&data.allowed&&!data.providerWriteLocked/);assert.match(a,/ch.reply.postMessage/);assert.match(b,/expiresAt>Date.now\(\)/);assert.match(w,/initial.canSubmit!==true/);assert.match(w,/submission.proofPath!==path/);assert.match(w,/submission.transactionReference!==body.transactionReference/);assert.match(w,/s.offset!==s.bytes.length/);assert.doesNotMatch(w,/localStorage|sessionStorage/);});

test("Android payment file transport rejects wrong order, wrong ID, oversize and incomplete data; returns the exact received file",async()=>{
 const {stripTypeScriptTypes}=await import("node:module"),{runInNewContext}=await import("node:vm"),{File}=await import("node:buffer");
 const module={exports:{}},draft={method:"MTN_MOMO",reference:"TEST-0001",notes:"fixture"};
 const source=stripTypeScriptTypes(read("components/native-android-payment-proof.ts")).replace(/^import[^\n]+\n/m,"").replace(/\bexport\s+(?=(?:async\s+)?function\s)/g,"");
 assert.doesNotMatch(source,/^\s*(?:import|export)\s/m);
 runInNewContext(source+"\nmodule.exports={createPaymentProofTransfer,submitAndroidPaymentProof};",{module,File,Uint8Array,atob,parsePaymentDraft:JSON.parse,paymentRoute:r=>/^\/events\/payment\/[A-Za-z0-9_-]+$/.test(r)});
 const id="00000000-0000-4000-8000-000000000001",begin={id,mime:"application/pdf",size:5,draft:JSON.stringify(draft)},chunk={id,index:0,data:Buffer.from("%PDF-").toString("base64")};
 const transfer=module.exports.createPaymentProofTransfer(),send=(action,v)=>transfer.receive(action,JSON.stringify(v));
 assert.throws(()=>send("paymentProofBegin",{...begin,size:10*1024*1024+1}));
 send("paymentProofBegin",begin);assert.throws(()=>send("paymentProofSubmit",{id}));
 send("paymentProofBegin",begin);assert.throws(()=>send("paymentProofChunk",{...chunk,index:1}));
 send("paymentProofBegin",begin);assert.throws(()=>send("paymentProofChunk",{...chunk,id:"00000000-0000-4000-8000-000000000002"}));
 send("paymentProofBegin",begin);send("paymentProofChunk",chunk);const proof=send("paymentProofSubmit",{id});
 assert.equal(proof.file.type,"application/pdf");assert.equal(await proof.file.text(),"%PDF-");assert.equal(proof.draft.reference,draft.reference);
 assert.throws(()=>send("paymentProofSubmit",{id}));
});


test("Android BA transfer requires both ordered documents, valid consent and location",async()=>{
 const {stripTypeScriptTypes}=await import("node:module"),{runInNewContext}=await import("node:vm"),{File}=await import("node:buffer");
 const module={exports:{}};
 const source=stripTypeScriptTypes(read("components/native-android-ba-proof.ts")).replace(/\bexport\s+(?=(?:async\s+)?function\s)/g,"");
 assert.doesNotMatch(source,/^\s*(?:import|export)\s/m);
 runInNewContext(source+"\nmodule.exports={createBaProofTransfer,submitAndroidBaProof};",{module,File,Uint8Array,atob});
 const id="00000000-0000-4000-8000-000000000001",consents=JSON.stringify({programme:true,privacy:true,security:true,antiFraud:true});
 const begin={id,frontMime:"image/jpeg",frontSize:3,backMime:"application/pdf",backSize:5,lat:4,lng:9,consents};
 const front={id,side:"front",index:0,data:Buffer.from([255,216,255]).toString("base64")},back={id,side:"back",index:0,data:Buffer.from("%PDF-").toString("base64")};
 const transfer=module.exports.createBaProofTransfer(),send=(action,v)=>transfer.receive(action,JSON.stringify(v));
 for(const bad of [{...begin,lat:91},{...begin,backSize:10485761},{...begin,backMime:"image/gif"},{...begin,consents:JSON.stringify({programme:true,privacy:false,security:true,antiFraud:true})}])assert.throws(()=>send("baProofBegin",bad));
 send("baProofBegin",begin);assert.throws(()=>send("baProofChunk",back));
 send("baProofBegin",begin);send("baProofChunk",front);assert.throws(()=>send("baProofSubmit",{id}));
 send("baProofBegin",begin);assert.throws(()=>send("baProofChunk",{...front,index:1}));
 send("baProofBegin",begin);assert.throws(()=>send("baProofChunk",{...front,id:"00000000-0000-4000-8000-000000000002"}));
 send("baProofBegin",begin);send("baProofChunk",front);send("baProofChunk",back);const result=send("baProofSubmit",{id});
 assert.equal(result.front.type,"image/jpeg");assert.equal(await result.back.text(),"%PDF-");assert.equal(result.lat,4);assert.equal(result.lng,9);
 assert.throws(()=>send("baProofSubmit",{id}));
 send("baProofBegin",begin);transfer.clear();assert.throws(()=>send("baProofChunk",front));
});


test("Android BA agreement projection rejects wrong agreement, unsubmitted identity and unsafe document",async()=>{
 const {stripTypeScriptTypes}=await import("node:module"),{runInNewContext}=await import("node:vm");
 const module={exports:{}},source=stripTypeScriptTypes(read("components/native-b6-residual.ts")).replace(/\bexport\s+(?=(?:async\s+)?function\s|const\s)/g,"");
 runInNewContext(source+"\nmodule.exports={parseNativeBaAgreement};",{module});
 const parse=module.exports.parseNativeBaAgreement;
 const fixture={partner:{agreementId:"agreement-1"},kyc:{status:"SUBMITTED"},agreement:{id:"agreement-1",version:"BA-2026.09",documentContent:"Accord\nEngagements",status:"ACCEPTED",agreementType:"BRAND_AMBASSADOR_FREELANCE"}};
 assert.equal(parse(fixture).document,fixture.agreement.documentContent);
 assert.equal(parse({...fixture,partner:{agreementId:"other"}}),null);
 assert.equal(parse({...fixture,kyc:{status:"PENDING"}}),null);
 assert.equal(parse({...fixture,agreement:{...fixture.agreement,status:"DRAFT"}}),null);
 assert.equal(parse({...fixture,agreement:{...fixture.agreement,documentContent:"x".repeat(16001)}}),null);
 assert.equal(parse({...fixture,agreement:{...fixture.agreement,documentContent:"bad\u0000"}}),null);
 const n=read(k+"NativeBaAgreementCard.kt"),b=read("components/NativeB6CatalogPreview.tsx");
 assert.match(n,/Text\(agreement.document/);assert.match(b,/msg.action==="baBack"/);assert.doesNotMatch(n,/SharedPreferences|WebView|Clipboard/);
});


test("Native event creation has explicit consent, bounded domains and confirmation readback",()=>{
 const n=read(k+"NativeEventCreateForm.kt"),b=read("components/NativeB6CatalogPreview.tsx"),a=read("components/native-android-event-create.ts");
 assert.match(n,/NativeEventCreateContract.valid\(data,raw\)/);assert.match(n,/onAction\("eventCreateSubmit",raw\)/);assert.match(a,/d.rightsAccepted!==true\|\|d.safetyAccepted!==true/);assert.match(a,/days>EVENT_MAX_DAYS/);assert.match(a,/event.id!==eventId/);assert.match(a,/after\?\.purpose!=="PUBLICATION"/);assert.match(b,/await createAndroidEvent/);
});
test("Native event registration opens only the exact safe HTTPS destination",()=>{
 const n=read(k+"NativeEventRegistrationCard.kt"),b=read("components/NativeB6CatalogPreview.tsx"),a=read(k+"MainActivity.kt"),c=read(k+"NativeB6CatalogScreen.kt");
 assert.match(n,/u.scheme=="https"/);assert.match(n,/u.userInfo==null/);assert.match(c,/data.eventRegistrationUrl==value/);assert.match(b,/u.protocol==="https:"/);assert.match(a,/if\(action=="eventRegistrationOpen"\)/);assert.match(a,/openInChrome\(value\)/);
});


test("Native CV import transfer rejects incomplete and non-PDF payloads",async()=>{
 const {stripTypeScriptTypes}=await import("node:module"),{runInNewContext}=await import("node:vm"),{File}=await import("node:buffer");
 const module={exports:{}},source=stripTypeScriptTypes(read("components/native-android-cv-import.ts")).replace(/\bexport\s+(?=function\s)/g,"");
 runInNewContext(source+"\nmodule.exports={createCvImportTransfer};",{module,File,Uint8Array,atob});
 const t=module.exports.createCvImportTransfer(),id="00000000-0000-4000-8000-000000000001",begin={id,mime:"application/pdf",size:5},chunk={id,index:0,data:Buffer.from("%PDF-").toString("base64")},send=(a,v)=>t.receive(a,JSON.stringify(v));
 assert.throws(()=>send("cvImportBegin",{...begin,size:3145729}));
 send("cvImportBegin",begin);assert.throws(()=>send("cvImportSubmit",{id}));
 send("cvImportBegin",begin);assert.throws(()=>send("cvImportChunk",{...chunk,index:1}));
 send("cvImportBegin",begin);send("cvImportChunk",{...chunk,data:Buffer.from("abcde").toString("base64")});assert.throws(()=>send("cvImportSubmit",{id}));
 send("cvImportBegin",begin);send("cvImportChunk",chunk);assert.equal(await send("cvImportSubmit",{id}).text(),"%PDF-");
});


test("Mobility registration role is restricted to a single dashboard, and operational role remains server-gated",async()=>{
 const {alphaNativeActive}=await import("../lib/alpha-navigation.ts");
 const {fetchProviderCatalog}=await import("../components/native-b6-provider.ts");
 const route="/bons-plans/mobility/partner/dashboard";
 assert.equal(alphaNativeActive("mobility-onboarding",route),route);
 assert.equal(alphaNativeActive("mobility-onboarding","/bons-plans/mobility/partner/dossiers"),null);
 assert.equal(alphaNativeActive("mobility-onboarding","/admin"),null);
 const old=globalThis.fetch;
 try{
  globalThis.fetch=async()=>({ok:true,json:async()=>({provider:null,termsVersion:"JOBLY-MOBILITY-PROVIDER-2026-11-05-v1"})});
  const data=await fetchProviderCatalog(route,{},undefined,true);
  assert.equal(data.rows[0].category,"PROVIDER_REGISTER");
  assert.ok(data.rows.every(row=>row.href===null));
  await assert.rejects(()=>fetchProviderCatalog(route,{}));
  await assert.rejects(()=>fetchProviderCatalog("/bons-plans/mobility/partner/dossiers",{},undefined,true));
  globalThis.fetch=async()=>({ok:true,json:async()=>({provider:{status:"PENDING_REVIEW",kycStatus:"PENDING",providerType:"FINANCE"}})});
  const pending=await fetchProviderCatalog(route,{},undefined,true);
  assert.ok(pending.rows.every(row=>row.category==="INFO"&&row.href===null));
 }finally{globalThis.fetch=old;}
});


test("Android qualification admission matrix covers every coded and partial route exactly once",()=>{
 const r=JSON.parse(read("docs/design/native-route-register-20261210.json")),expected=r.pages.filter(x=>!x.android.includes("FALLBACK")).map(x=>x.route).sort();
 const testFile=read("apps/android/app/src/androidTest/java/com/jobly/android/NativeRouteAdmissionTest.kt");
 const actual=[...testFile.matchAll(/arrayOf\("([^"]+)","[^"]+","[^"]+","[^"]+"\)/g)].map(x=>x[1]).sort();
 assert.deepEqual(actual,expected);assert.equal(new Set(actual).size,actual.length);assert.equal(actual.length,53);
 assert.match(testFile,/matchesB6Owner\("other-owner"/);assert.match(testFile,/nav.reset\(\)/);
});
test("Android application submit and tracking require authoritative confirmation and lock uncertain writes",()=>{
 const r=read("app/applications/review/[id]/page.tsx"),t=read("app/candidatures/page.tsx");
 assert.match(r,/await confirmNative\(edited\)/);assert.match(r,/before.application.tailoredCvText!==data.application.tailoredCvText/);assert.match(r,/after\?\.application.status==="SUBMITTED"/);assert.match(r,/nativeUncertain.current=true/);
 assert.match(t,/if\(payload\)await patch\(app.id,payload,true\)/);assert.match(t,/nativeLocked.current.add\(id\)/);assert.match(t,/body.application\?\.id===id&&exact/);
});


test("Native Career refresh revalidates owner and reloads authoritative assessments; evidence stays route scoped",()=>{
 const p=read("components/career/CareerSurface.tsx"),n=read(k+"NativeCareerProjectionScreen.kt");
 assert.match(p,/msg.action==="refresh"/);assert.match(p,/close\(\);autoOpened.current=null;await Promise.all\(\[career.reload\(\)/);
 assert.match(n,/require\(kind=="readiness"\)/);assert.match(n,/steps.size==steps.distinct\(\).size/);assert.match(n,/onAction\("refresh"\)/);
 assert.match(p,/v.evidence.map\(x=>clean\(x,400\)\)/);
});


test("B6 mobile quick access is a responsive native grid with route-authorized callbacks",()=>{
 const n=read(k+"NativeB6ShortcutGrid.kt"),c=read(k+"NativeB6CatalogScreen.kt");
 assert.match(n,/config.fontScale>=1.5f/);assert.match(n,/actions.chunked\(columns\)/);
 assert.match(n,/NativeB6CatalogContract.permits\(data,action.action,action.value\)/);
 assert.match(c,/NativeB6ShortcutGrid\(data,lang,onAction\)/);
 assert.ok(c.indexOf("NativeB6ShortcutGrid(data,lang,onAction)")<c.indexOf("items(visible,key="));
});


test("Four Android Career views have bounded native loading, error and expiry states without private data",()=>{
 const p=read("components/career/CareerSurface.tsx"),n=read(k+"NativeCareerProjectionScreen.kt"),m=read(k+"MainActivity.kt"),ui=read(k+"NativeCareerStatusScreen.kt");
 assert.match(p,/screenState!=="ready"\?\{kind,state:screenState\}/);
 assert.match(n,/o.keys\(\).asSequence\(\).toSet\(\)==setOf\("kind","state"\)/);
 assert.match(m,/NativeCareerProjectionContract.empty\(projectionSnapshot.kind,"expired"\)/);
 assert.match(m,/projection.screenState!="ready"&&\(action !in setOf\("web","refresh"\)/);
 assert.match(ui,/AlphaSkeletonCard/);assert.match(ui,/native-career-retry/);
});


test("Candidatures Android exposes native catalog, exact selection and read-only refresh",()=>{
 const n=read(k+"NativeApplicationCatalogScreen.kt"),p=read("app/candidatures/page.tsx"),m=read(k+"MainActivity.kt");
 assert.match(n,/data.rows.any\{it.id==value\}/);assert.match(n,/rows.map\{it.id\}.distinct\(\)/);
 assert.match(p,/rows.some\(r=>r.id===msg.value\)/);assert.match(p,/document.documentElement.dataset.joblyNativeTabs!=="true"/);
 assert.match(m,/NativeApplicationCatalogContract.permits\(row.catalog,action,value\)/);
});

test("Wave 1 Journey reads recorded evidence and scenarios, automatic owner handshake and recovery locks",()=>{
 const p=read("app/career-journey/page.tsx"),n=read(k+"NativeJobDetailScreen.kt"),d=read(k+"NativeJourneyDetails.kt"),m=read(k+"MainActivity.kt");
 assert.match(p,/useNativeAlphaTabs\(alpha,"talent","\/career-journey",lang\)/);
 assert.match(p,/recoveryRef.current!==recovery.payload/);
 assert.match(n,/require\(data.screenState=="ready"&&raw.length<=6000\)/);
 assert.match(d,/evidence.map\{it.id\}.distinct\(\)/);
 assert.match(m,/NativeCareerJourneyContract.permitsAction\(journey,action\)/);
 assert.match(p,/window.addEventListener\("online",online\)/);
});

test("Wave 1 native Journey success requires fresh canonical readback for every mutation",()=>{
 const p=read("app/career-journey/page.tsx");
 assert.match(p,/const readback=await load\(\)/);
 assert.match(p,/row.id===body.requestId&&row.missionId===body.missionId/);
 assert.match(p,/if\(!exact\)throw Error\("Lecture de confirmation non concordante."\)/);
 assert.match(p,/previewSeq.current\+\+;preview.current\?\.\(\)/);
});
