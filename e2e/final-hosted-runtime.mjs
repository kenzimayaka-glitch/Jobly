// Parallel B2/B3/B4 bounded application qualification.
// No provider calls, no production, no admin elevation, no payments or messages.
import assert from "node:assert/strict";
import {randomUUID,randomBytes} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import path from "node:path";
import {createClient} from "@supabase/supabase-js";
import sharp from "sharp";
import {hostedHeaders} from "./hosted-access.mjs";
const bulk=process.argv[2],ref="ofqqrryamslxoqkklraw",url="https://"+ref+".supabase.co",base="https://jobly-c0651-b653hvn5s-portfolio-5555.vercel.app";
assert.ok(["B2","B3","B4"].includes(bulk));
assert.equal(process.env.E2E_PROJECT_REF,ref);assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,url);assert.equal(process.env.E2E_BASE_URL,base);
const key=process.env.SUPABASE_SECRET_KEY||"",pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||"";
if(key.startsWith("eyJ")){const payload=JSON.parse(Buffer.from(key.split(".")[1],"base64url"));assert.equal(payload.ref,ref);assert.equal(payload.role,"service_role");}else assert.ok(key.startsWith("sb_secret_"));
assert.ok(pub.startsWith("sb_publishable_"));
// OIDC identity is acquired on demand and refreshed before expiry.
const hostedFetch=async(route,init={})=>{const target=new URL(route,base);assert.equal(target.origin,base);return fetch(target,{...init,redirect:"manual",headers:{...await hostedHeaders(),...init.headers}});};
const opts={auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}};
const db=createClient(url,key,opts),run=randomUUID(),checks=[],actors=[];
let cleanup=true,browser;
const notificationFixtures=[], institutionFixtures=[];
async function check(id,fn){try{await fn();checks.push({id,status:"PASS"});}catch(e){checks.push({id,status:"FAIL",reason:e?.code==="ERR_ASSERTION"?"Assertion failed (details redacted)":"Execution failed (details redacted)"});}console.log("HOSTED_CHECK "+JSON.stringify(checks.at(-1)));}
console.log("HOSTED_FIXTURE_RUN "+JSON.stringify({bulk,run}));
async function api(route,actor=null,method="GET",body){
 const headers=await hostedHeaders();
 if(actor){headers.authorization="Bearer "+actor.token;headers["x-jobly-device-id"]="bulk-"+actor.id;}
 if(body!==undefined)headers["content-type"]="application/json";
 const res=await fetch(base+route,{method,headers,body:body===undefined?undefined:JSON.stringify(body),redirect:"manual",signal:AbortSignal.timeout(30000)});
 if(route==="/api/jia/timed-voice"||route==="/api/recruiter/gmail/import")console.log("HOSTED_API_STATUS "+JSON.stringify({route,method,authenticated:Boolean(actor),status:res.status}));
 return {status:res.status,data:await res.json().catch(()=>null),headers:res.headers};
}
async function uploadPhoto(actor,bytes,mime,kind="profile",filename="fixture.bin"){
 const form=new FormData();form.append("kind",kind);form.append("photo",new Blob([bytes],{type:mime}),filename);
 const headers={...await hostedHeaders(),...(actor?{authorization:"Bearer "+actor.token,"x-jobly-device-id":"bulk-"+actor.id}:{})};
 const res=await fetch(base+"/api/auth/profile-photo",{method:"POST",headers,body:form,redirect:"manual",signal:AbortSignal.timeout(30000)});
 return {status:res.status,data:await res.json().catch(()=>null)};
}
function fixturePhotoPath(raw,actor){
 const u=new URL(raw),prefix="/storage/v1/object/sign/profile-photos-private/"+actor.authId+"/";
 assert.equal(u.origin,url);assert.ok(u.pathname.startsWith(prefix));assert.ok(u.searchParams.get("token"));assert.equal(u.hash,"");
 const name=u.pathname.slice(prefix.length);assert.match(name,/^[0-9a-f-]{36}\.(jpg|png|webp)(\.hero\.png)?$/i);
 return actor.authId+"/"+name;
}
async function expected(id,route,status,actor=null,method="GET",body,verify){
 await check(id,async()=>{const r=await api(route,actor,method,body);assert.equal(r.status,status,"HTTP "+r.status+" expected "+status);if(verify)assert.ok(verify(r.data),"Business invariant");});
}
async function openBrowser(){const {chromium}=await import(pathToFileURL(path.resolve(".e2e-tools/node_modules/playwright/index.mjs")).href);return chromium.launch({headless:true});}
const contextStates=new WeakMap();
async function closeHostedContext(ctx){
 if(!ctx)return;
 const state=contextStates.get(ctx);
 if(state)state.closing=true;
 // Drain registered route handlers before destroying their upstream request context.
 await ctx.unrouteAll({behavior:"wait"});
 await ctx.close();
}
async function hostedContext(viewport,actor=null){
 browser=browser||await openBrowser();
 const context=await browser.newContext({viewport,serviceWorkers:"block"});
 const state={closing:false};contextStates.set(context,state);
 await context.route("**/*",async route=>{
  try{
   if(state.closing)return await route.abort();
   const origin=new URL(route.request().url()).origin;
   if(origin===base){
    // Use a real upstream response, never follow redirects with the identity header.
    const response=await route.fetch({headers:{...route.request().headers(),...await hostedHeaders()},maxRedirects:0,timeout:30000});
    if(state.closing)return await route.abort();
    return await route.fulfill({response});
   }
   if(actor&&origin===url)return await route.continue();
   return await route.abort();
  }catch(e){
   if(!state.closing&&e?.name!=="TargetClosedError"&&e?.name!=="TargetClosedError2")checks.push({id:"hosted upstream route failure",status:"FAIL",reason:"network/route error (details redacted)"});
   await route.abort().catch(()=>{});
  }
 });
 if(actor){const session=(await actor.client.auth.getSession()).data.session;assert.ok(session);await context.addInitScript(({origin,key,session})=>{if(location.origin===origin&&!sessionStorage.getItem("jobly-e2e-initial-seed")){sessionStorage.setItem("jobly-e2e-initial-seed","1");localStorage.setItem(key,JSON.stringify(session));localStorage.setItem("jobly-remember-me","1");}}, {origin:base,key:"sb-"+ref+"-auth-token",session});}
 return context;
}
async function authenticatedPage(actor,route,fn){
 for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
  const ctx=await hostedContext(viewport,actor);
  try{const page=await ctx.newPage();const response=await page.goto(base+route,{waitUntil:"domcontentloaded",timeout:30000});assert.equal(response?.status(),200);await fn(page);assert.equal(new URL(page.url()).origin,base);}
  finally{await closeHostedContext(ctx);}
 }
}
async function provision(role){
 const email="jobly-e2e-"+bulk.toLowerCase()+"-"+role.toLowerCase()+"-"+run+"@jobly.test",password="JlyE2E!"+randomBytes(32).toString("base64url")+"aA9!";
 const a=await db.auth.admin.createUser({email,password,email_confirm:true,app_metadata:{e2e_fixture:true,e2e_role:role,e2e_ci_run:run}});
 assert.equal(a.error,null);assert.ok(a.data.user?.id);
 const actor={id:randomUUID(),authId:a.data.user.id,email,role,appCreated:false,client:null,token:null};actors.push(actor);
 assert.equal(a.data.user.app_metadata?.e2e_ci_run,run);
 const insert=await db.from("User").insert({id:actor.id,authUserId:actor.authId,email,username:"qa_"+role.toLowerCase()+"_"+run.replaceAll("-","").slice(0,16),role,country:"CM",displayName:"QA "+bulk,privacyAcceptedAt:new Date().toISOString()});
 assert.equal(insert.error,null);actor.appCreated=true;
 actor.client=createClient(url,pub,opts);const s=await actor.client.auth.signInWithPassword({email,password});assert.equal(s.error,null);assert.equal(s.data.user?.id,actor.authId);actor.token=s.data.session?.access_token;assert.ok(actor.token);return actor;
}
const config={
 B2:{pages:["/talent/profile","/talent/cvs","/cv","/candidatures/gmail","/recruiter","/recruiter/jobs","/recruiter/ats","/recruiter/talents","/notifications"],guards:[["/api/talent/cv/original","GET"],["/api/applications","GET"],["/api/applications","POST"],["/api/recruiter/jobs","GET"],["/api/recruiter/jobs","POST"],["/api/notifications","GET"],["/api/recruiter/gmail/status","GET"]]},
 B3:{pages:["/career-brain","/career-journey","/career-os","/career-gps","/communities","/bons-plans","/campus","/partner","/admin"],guards:[["/api/jia/conversations","GET"],["/api/jia/conversations","POST"],["/api/campus/opportunities","GET"],["/api/partner/commissions","GET"],["/api/admin/context","POST"]]},
 B4:{pages:["/bons-plans/mobility","/bons-plans/mobility/talent/request","/bons-plans/mobility/talent/status","/institution/mobility","/recruiter/mobility","/events","/events/create"],guards:[["/api/mobility/request","GET"],["/api/institution/mobility/funding/disburse","POST"],["/api/events","POST"],["/api/admin/events/manual-payments","GET"]]}
}[bulk];
try{
 // Fail closed before any fixture creation if platform access is unavailable.
 const gate=await api("/api/auth/profile-photo");assert.equal(gate.status,401);
 assert.equal(gate.data?.message,"Session requise.","Vercel protection is not application auth");
 const pre=await db.auth.admin.listUsers({page:1,perPage:1});assert.equal(pre.error,null);
 for(const [route,method] of config.guards)await expected("anonymous "+method+" "+route,route,401,null,method,method==="POST"?{}:undefined);
 const talent=await provision("TALENT");checks.push({id:"real disposable Auth TALENT",status:"PASS"});
 const hostedIdentity=await api("/api/profile",talent);assert.equal(hostedIdentity.status,200);assert.equal(hostedIdentity.data?.user?.id,talent.id,"Hosted backend identity differs from dedicated E2E fixture");
 checks.push({id:"hosted backend exact E2E owner confirmed",status:"PASS"});
 if(bulk==="B2"){
  await expected("anonymous visibility read","/api/talent/discoverability",401);
  await expected("anonymous visibility write","/api/talent/discoverability",401,null,"POST",{publicDiscoverable:true});
  await expected("profile fixture creation","/api/profile",200,talent,"PUT",{section:"profil",headline:"Synthetic visibility fixture"});
  await expected("visibility private persisted","/api/talent/discoverability",200,talent,"POST",{publicDiscoverable:false},x=>x?.ok===true&&x.publicDiscoverable===false);
  await expected("visibility private reloaded","/api/talent/discoverability",200,talent,"GET",undefined,x=>x?.publicDiscoverable===false);
  await expected("visibility string refused","/api/talent/discoverability",400,talent,"POST",{publicDiscoverable:"false"});
  await expected("visibility invalid did not change","/api/talent/discoverability",200,talent,"GET",undefined,x=>x?.publicDiscoverable===false);
  // Only synthetic images; verify the existing E2E bucket before writing.
  const bucket=await db.storage.getBucket("profile-photos-private");assert.equal(bucket.error,null);assert.equal(bucket.data?.public,false);
  const png=await sharp({create:{width:32,height:24,channels:4,background:{r:32,g:64,b:96,alpha:0.5}}}).png().toBuffer();
  const jpg=await sharp({create:{width:32,height:24,channels:3,background:"blue"}}).jpeg().withMetadata({orientation:1}).toBuffer();
  let uploaded=null;
  await check("photo upload requires authentication",async()=>{assert.equal((await uploadPhoto(null,png,"image/png")).status,401);});
  await check("photo rejects forged MIME and SVG",async()=>{
   assert.equal((await uploadPhoto(talent,png,"image/jpeg")).status,400);
   assert.equal((await uploadPhoto(talent,Buffer.from("<svg/>"),"image/svg+xml")).status,400);
   const listed=await db.storage.from("profile-photos-private").list(talent.authId);assert.equal(listed.error,null);assert.equal(listed.data.length,0);
  });
  await check("photo hero requires existing source",async()=>{assert.equal((await uploadPhoto(talent,png,"image/png","hero")).status,409);});
  await check("photo upload stores normalized JPEG and owner reference",async()=>{
   const res=await uploadPhoto(talent,jpg,"image/jpeg","profile","misleading.svg");assert.equal(res.status,200);assert.equal(res.data?.ok,true);
   const key=fixturePhotoPath(res.data.url,talent);assert.ok(key.endsWith(".jpg"));assert.equal(res.data.heroUrl,null);assert.equal(res.data.visibility,"PRIVATE");
   const stored=await db.storage.from("profile-photos-private").download(key);assert.equal(stored.error,null);
   const meta=await sharp(Buffer.from(await stored.data.arrayBuffer())).metadata();assert.equal(meta.format,"jpeg");assert.equal(meta.exif,undefined);
   const row=await db.from("User").select("profilePhotoUrl,profilePhotoStoragePath,profilePhotoVisibility,profilePhotoConsentAt").eq("id",talent.id).single();assert.equal(row.error,null);assert.equal(row.data.profilePhotoUrl,null);assert.equal(row.data.profilePhotoStoragePath,key);assert.equal(row.data.profilePhotoVisibility,"PRIVATE");assert.equal(row.data.profilePhotoConsentAt,null);
   uploaded={url:res.data.url,key,heroUrl:res.data.heroUrl};
  });
  await check("photo hero PNG preserves alpha and derived owner path",async()=>{
   assert.ok(uploaded);const res=await uploadPhoto(talent,png,"image/png","hero","hero.png");assert.equal(res.status,200);assert.equal(fixturePhotoPath(res.data.url,talent),uploaded.key+".hero.png");
   const stored=await db.storage.from("profile-photos-private").download(fixturePhotoPath(res.data.url,talent));assert.equal(stored.error,null);
   const meta=await sharp(Buffer.from(await stored.data.arrayBuffer())).metadata();assert.equal(meta.format,"png");assert.equal(meta.hasAlpha,true);
  });
  await check("photo reference survives profile reload",async()=>{
   assert.ok(uploaded);const res=await api("/api/profile",talent);assert.equal(res.status,200);assert.equal(fixturePhotoPath(res.data.user.profilePhotoUrl,talent),uploaded.key);assert.equal(fixturePhotoPath(res.data.user.heroPhotoUrl,talent),uploaded.key+".hero.png");
  });
  await check("hosted authenticated photo UI consent and reload",async()=>{
   await authenticatedPage(talent,"/talent/profile",async page=>{
    const section=page.getByRole("region",{name:"Confidentialité de la photo"});
    await section.getByRole("img",{name:"Votre photo de profil"}).waitFor({timeout:20000});
    const publish=section.getByRole("button",{name:"Publier ma photo"});assert.ok(await publish.isDisabled());
    await section.getByRole("checkbox").check();await publish.click();
    await section.getByText("Publique — consentement actif",{exact:true}).waitFor({timeout:20000});
    try{await page.reload({waitUntil:"domcontentloaded"});await section.getByText("Publique — consentement actif",{exact:true}).waitFor({timeout:20000});}
    finally{await section.getByRole("button",{name:"Retirer mon consentement"}).click();await section.getByText("Privée",{exact:true}).waitFor({timeout:20000});}
   });
  });
  await check("photo replacement updates only the current owned reference",async()=>{
   assert.ok(uploaded);
   const next=await uploadPhoto(talent,png,"image/png","profile","new.png");assert.equal(next.status,200);assert.equal(next.data.ok,true);
   assert.notEqual(next.data.url,uploaded.url);const nextPath=fixturePhotoPath(next.data.url,talent);assert.ok(nextPath.endsWith(".png"));
   const profile=await api("/api/profile",talent);assert.equal(profile.status,200);assert.equal(fixturePhotoPath(profile.data.user.profilePhotoUrl,talent),nextPath);assert.equal(profile.data.user.profilePhotoVisibility,"PRIVATE");
   // Retain historical private media under the current retention policy.
   const prior=await db.storage.from("profile-photos-private").download(uploaded.key);assert.equal(prior.error,null);
  });
  await expected("anonymous owner photo read denied","/api/auth/profile-photo",401);
  await expected("anonymous consent write denied","/api/auth/profile-photo",401,null,"PATCH",{visibility:"PUBLIC",consent:true});
  await expected("public proxy denies private photo","/api/auth/profile-photo?userId="+talent.id,404);
  await expected("publication without explicit consent rejected","/api/auth/profile-photo",400,talent,"PATCH",{visibility:"PUBLIC",consent:"true"});
  await check("explicit consent and immediate revocation on synthetic photo",async()=>{
   const route="/api/auth/profile-photo?userId="+talent.id;
   const publish=await api("/api/auth/profile-photo",talent,"PATCH",{visibility:"PUBLIC",consent:true});
   assert.equal(publish.status,200);assert.equal(publish.data.visibility,"PUBLIC");
   try{
    const response=await hostedFetch(route,{cache:"no-store",signal:AbortSignal.timeout(30000)});
    assert.equal(response.status,200);assert.match(response.headers.get("content-type")||"",/^image\//);assert.match(response.headers.get("cache-control")||"",/no-store/);
    const row=await db.from("User").select("profilePhotoUrl,profilePhotoConsentAt,profilePhotoVisibility").eq("id",talent.id).single();assert.equal(row.error,null);assert.equal(row.data.profilePhotoUrl,route);assert.ok(row.data.profilePhotoConsentAt);
   }finally{
    const revoke=await api("/api/auth/profile-photo",talent,"PATCH",{visibility:"PRIVATE"});assert.equal(revoke.status,200);assert.equal(revoke.data.visibility,"PRIVATE");
   }
   const denied=await hostedFetch(route,{cache:"no-store",signal:AbortSignal.timeout(30000)});assert.equal(denied.status,404);
  });
  await check("raw object URL unavailable to anonymous clients",async()=>{
   const row=await db.from("User").select("profilePhotoStoragePath").eq("id",talent.id).single();assert.equal(row.error,null);
   const raw=db.storage.from("profile-photos-private").getPublicUrl(row.data.profilePhotoStoragePath).data.publicUrl;
   const denied=await fetch(raw,{cache:"no-store",signal:AbortSignal.timeout(30000)});assert.ok(!denied.ok);
  });
  // Never publish even a synthetic profile on the shared E2E discovery directory.
  await expected("own applications empty","/api/applications",200,talent,"GET",undefined,x=>Array.isArray(x?.applications)&&x.applications.length===0);
  await expected("invalid application rejected","/api/applications",400,talent,"POST",{},null);
  await expected("notifications scoped empty","/api/notifications",200,talent,"GET",undefined,x=>x?.count===0&&x.notifications.length===0);
  const observer=await provision("PARTNER");
  checks.push({id:"real disposable notification observer",status:"PASS"});
  const notificationId=randomUUID();
  notificationFixtures.push({id:notificationId,userId:talent.id});
  await check("notification fixture persisted in-app only",async()=>{
   const r=await db.from("Notification").insert({id:notificationId,userId:talent.id,type:"SYSTEM",title:"QA "+run,body:"Synthetic in-app notification",channels:{inApp:true,email:false,push:false}});
   assert.equal(r.error,null);
  });
  await expected("notification owner receives unread item","/api/notifications",200,talent,"GET",undefined,x=>x?.count===1&&x.notifications[0].id===notificationId&&x.notifications[0].readAt===null);
  await check("hosted authenticated notification UI visible and isolated",async()=>{
   await authenticatedPage(talent,"/notifications",async page=>{await page.getByText("QA "+run,{exact:true}).waitFor({timeout:20000});});
   await authenticatedPage(observer,"/notifications",async page=>{await page.getByText(/Aucune notification dans cette vue|No notifications in this view/).waitFor({timeout:20000});assert.equal(await page.getByText("QA "+run,{exact:true}).count(),0);});
  });
  await expected("notification cannot be listed by another account","/api/notifications",200,observer,"GET",undefined,x=>x?.count===0);
  await expected("notification cannot be marked read by another account","/api/notifications",404,observer,"PATCH",{id:notificationId});
  await expected("notification unauthenticated mutation denied","/api/notifications",401,null,"PATCH",{id:notificationId});
  await expected("malformed notification UUID rejected","/api/notifications",400,talent,"PATCH",{id:"not-a-uuid"});
  await expected("unknown notification UUID rejected","/api/notifications",404,talent,"PATCH",{id:randomUUID()});
  await check("notification private responses are never cached",async()=>{
   for(const [actor,method,body,status] of [[talent,"GET",undefined,200],[null,"GET",undefined,401],[talent,"PATCH",{id:"invalid"},400],[observer,"PATCH",{id:notificationId},404]]){
    const r=await api("/api/notifications",actor,method,body);
    assert.equal(r.status,status);assert.match(r.headers.get("cache-control")||"",/no-store/);
   }
  });
  await check("notification read persists and replay is idempotent",async()=>{
   const first=await api("/api/notifications",talent,"PATCH",{id:notificationId});
   assert.equal(first.status,200);assert.ok(first.data.notification.readAt);
   const second=await api("/api/notifications",talent,"PATCH",{id:notificationId});
   assert.equal(second.status,200);assert.equal(second.data.notification.readAt,first.data.notification.readAt);
   const list=await api("/api/notifications",talent);
   assert.equal(list.status,200);assert.equal(list.data.notifications[0].readAt,first.data.notification.readAt);
  });
  // Exercise the native provider proof on an owned disposable E2E identity.
  // generateLink returns an OTP for custom delivery; it does not send mail.
  // Never log any token, link, session, or provider response.
  await check("native recovery OTP is owner-bound and single-use without external delivery",async()=>{
   const identity=await db.auth.admin.getUserById(observer.authId);
   assert.ok(!identity.error&&identity.data.user?.email===observer.email&&identity.data.user?.app_metadata?.e2e_ci_run===run,"Fixture identity not confirmed");
   const generated=await db.auth.admin.generateLink({type:"recovery",email:observer.email});
   assert.ok(!generated.error&&generated.data.user?.id===observer.authId,"Native recovery proof generation failed");
   const otp=generated.data.properties?.email_otp;
   // Length and numeric class only, never the code, hash, link or response.
   const format={present:typeof otp==="string",length:typeof otp==="string"?otp.length:0,numeric:typeof otp==="string"&&/^[0-9]+$/.test(otp)};
   console.log("JOBLY_NATIVE_RECOVERY_FORMAT "+JSON.stringify(format));
   const {isRecoveryCode}=await import("../lib/recovery-policy.ts");
   assert.ok(isRecoveryCode(otp),"Native provider OTP is absent or outside supported 6–10 digit contract");
   const verifier=createClient(url,pub,opts);
   try{
    const verified=await verifier.auth.verifyOtp({email:observer.email,token:otp,type:"recovery"});
    assert.ok(!verified.error&&verified.data.user?.id===observer.authId&&Boolean(verified.data.session),"Native recovery proof verification failed");
   }finally{
    const revoked=await verifier.auth.signOut({scope:"local"});
    assert.ok(!revoked.error,"Disposable recovery session revocation failed");
   }
   // A fresh client cannot accidentally reuse the verified session.
   const replayClient=createClient(url,pub,opts);
   try{
    const replay=await replayClient.auth.verifyOtp({email:observer.email,token:otp,type:"recovery"});
    assert.ok(Boolean(replay.error)&&!replay.data.session,"Native recovery proof replay was not rejected");
   }finally{
    const current=await replayClient.auth.getSession();
    if(current.data.session)await replayClient.auth.signOut({scope:"local"});
   }
  });
  await check("another account cannot retrieve private owner photo",async()=>{
   const own=await api("/api/auth/profile-photo",observer);assert.equal(own.status,200);assert.equal(own.data.url,null);
   const denied=await api("/api/auth/profile-photo?userId="+talent.id,observer);assert.equal(denied.status,404);
  });
  await expected("talent denied recruiter workspace","/api/recruiter/jobs",403,talent);
  await expected("CV missing controlled","/api/talent/cv/original",404,talent);
  await expected("batch empty rejected","/api/applications/batch",400,talent,"POST",{offers:[]});
  await expected("batch FREE bulk denied","/api/applications/batch",403,talent,"POST",{offers:[{offerId:randomUUID()},{offerId:randomUUID()}]});
  await expected("talent denied recruiter talent discovery","/api/recruiter/talents",403,talent);
  await expected("anonymous denied Gmail import","/api/recruiter/gmail/import",401,null,"POST",{},x=>x?.message==="Session Jobly requise.");
  await expected("talent denied Gmail token use","/api/recruiter/gmail/import",403,talent,"POST",{},x=>x?.message==="Espace recruteur requis.");
  await expected("partner denied Gmail token use","/api/recruiter/gmail/import",403,observer,"POST",{},x=>x?.message==="Espace recruteur requis.");
  // Flag-on route security on actual isolated preview; no OTP delivery to a real address.
  const identityPost=async(route,body,origin=base,cookie="")=>{
   const headers={...await hostedHeaders(),"content-type":"application/json",origin,...(cookie?{cookie}:{})};
   const res=await fetch(base+route,{method:"POST",headers,body:JSON.stringify(body),redirect:"manual",signal:AbortSignal.timeout(30000)});
   console.log("HOSTED_IDENTITY_STATUS "+JSON.stringify({route,action:body.action,status:res.status}));
   return {status:res.status,data:await res.json().catch(()=>null),headers:res.headers};
  };
  await check("activation contact rejects cross-origin request with flag enabled",async()=>{const r=await identityPost("/api/auth/activation/contact",{action:"verify",identifier:""}, "https://invalid.example");assert.equal(r.status,403);assert.equal(r.data?.message,"Requête non autorisée.");});
  await check("activation contact rejects invalid identifier with flag enabled",async()=>{const r=await identityPost("/api/auth/activation/contact",{action:"verify",identifier:""});assert.equal(r.status,400);});
  await check("recovery rejects cross-origin request with flag enabled",async()=>{const r=await identityPost("/api/auth/recovery",{action:"verify",code:"000000"}, "https://invalid.example");assert.equal(r.status,403);assert.equal(r.data?.message,"Requête non autorisée.");});
  await check("recovery rejects verify without challenge",async()=>{const r=await identityPost("/api/auth/recovery",{action:"verify",code:"00000000"});assert.equal(r.status,400);});
  await check("recovery rejects reset without grant",async()=>{const r=await identityPost("/api/auth/recovery",{action:"reset",password:"synthetic-only",confirmation:"synthetic-only"});assert.equal(r.status,401);});
  await check("recovery unknown synthetic address returns generic sealed challenge without delivery",async()=>{
   const email="jobly-e2e-absent-"+randomUUID()+"@jobly.test";
   const found=await db.from("User").select("id").eq("email",email).limit(1);assert.ok(!found.error&&!found.data?.length);
   const r=await identityPost("/api/auth/recovery",{action:"request",email,mode:"identifier"});assert.equal(r.status,200);assert.match(r.data?.message||"",/Si les informations correspondent/);
   const c=r.headers.get("set-cookie")||"";assert.match(c,/jobly_recovery_v2=/);assert.match(c,/HttpOnly/i);assert.match(c,/Secure/i);assert.match(c,/SameSite=Strict/i);assert.match(r.headers.get("cache-control")||"",/no-store/i);
   const proof=c.split(";")[0];assert.equal((await identityPost("/api/auth/recovery",{action:"verify",code:"00000000"},base,proof)).status,400);
  });
 }else if(bulk==="B3"){
  // Hosted voice must actually answer 200; no local binary or mock is accepted.
  await expected("timed voice requires authentication","/api/jia/timed-voice",401,null,"POST",{text:"Synthetic voice",lang:"en"});
  await expected("timed voice rejects unsupported language","/api/jia/timed-voice",400,talent,"POST",{text:"Synthetic voice",lang:"xx"});
  await expected("timed voice rejects oversized text","/api/jia/timed-voice",400,talent,"POST",{text:"a".repeat(2049),lang:"fr"});
  for(const [lang,phrase,profileId] of [["fr","Bonjour, je suis votre assistante JOBLY.","jia-fr-female-v1"],["en","Hello, I am your JOBLY assistant.","jia-en-female-v1"],["ar","مرحبًا بكم.","jia-ar-female-v1"],["pt","Bom dia, como posso ajudar?","jia-pt-female-v1"],["es","Buenos días, ¿cómo puedo ayudar?","jia-es-female-v1"],["sw","Habari, ninaweza kukusaidiaje?","jia-sw-female-v1"]]){
   await check("authenticated native timed voice "+lang,async()=>{
    const res=await api("/api/jia/timed-voice",talent,"POST",{text:phrase,lang});
    assert.equal(res.status,200);assert.match(res.headers.get("cache-control")||"",/no-store/);
    const payload=res.data;
    assert.ok(payload?.profileId===profileId,"Voice profile mismatch");
    assert.ok(typeof payload.audioBase64==="string"&&payload.audioBase64.length<4_100_000,"Missing bounded audio");
    const wav=Buffer.from(payload.audioBase64,"base64");
    assert.ok(wav.length>44&&wav.toString("ascii",0,4)==="RIFF"&&wav.toString("ascii",8,12)==="WAVE","Invalid PCM container");
    assert.ok(payload.durationMs>100&&payload.durationMs<=30000,"Voice duration invalid");
    assert.ok(Array.isArray(payload.events)&&payload.events.length>=2&&payload.events.every(e=>Number.isFinite(e.atMs)&&e.atMs>=0&&e.atMs<=payload.durationMs+20),"Invalid phoneme timing");
    let energy=0,n=0;for(let i=44;i+1<wav.length;i+=2){const x=wav.readInt16LE(i);energy+=x*x;n++;}
    assert.ok(n>0&&Math.sqrt(energy/n)>10,"Silent waveform");
   });
  }
  await expected("own empty conversation","/api/jia/conversations?ecosystem=TALENT",200,talent,"GET",undefined,x=>x?.conversation===null&&x.messages.length===0);
  await expected("foreign admin ecosystem denied","/api/jia/conversations?ecosystem=ADMIN",403,talent);
  // Empty mode is a validation error, not proof of authorization denial.
  await expected("admin invalid mode","/api/admin/context",400,talent,"POST",{});
  await expected("admin root denial","/api/admin/context",403,talent,"POST",{mode:"ADMIN"});
  await expected("admin cannot switch unauthorized user mode","/api/admin/context",403,talent,"POST",{mode:"USER"});
  await expected("Career review requires paid entitlement","/api/career-journey/reassess",403,talent,"POST",{},x=>x?.requiredPlan==="START");
  await expected("JIA prediction anonymous denied","/api/jia/predict",401,null,"POST",{});
  await expected("JIA foreign ecosystem create denied","/api/jia/conversations",403,talent,"POST",{action:"create",ecosystem:"ADMIN"});
  const other=await provision("PARTNER");
  checks.push({id:"real disposable Auth PARTNER",status:"PASS"});
  await expected("partner own empty conversation","/api/jia/conversations?ecosystem=PARTNER",200,other,"GET",undefined,x=>x?.conversation===null&&x.messages.length===0);
  const creation=await api("/api/jia/conversations",talent,"POST",{action:"create",ecosystem:"TALENT"});
  const cid=creation.data?.conversation?.id;
  await check("JIA persisted conversation creation",async()=>{assert.equal(creation.status,201);assert.ok(cid);assert.equal(creation.data.conversation.userId,talent.id);});
  if(cid && creation.status===201){
   const mid=randomUUID(), message={id:mid,role:"user",text:"Synthetic B3 persistence check"};
   const payload={action:"append",conversationId:cid,message};
   await expected("JIA append message","/api/jia/conversations",200,talent,"POST",payload,x=>x?.message?.id===mid);
   await expected("JIA retry same message","/api/jia/conversations",200,talent,"POST",payload,x=>x?.message?.id===mid);
   await expected("JIA reload persisted history","/api/jia/conversations?ecosystem=TALENT&conversationId="+cid,200,talent,"GET",undefined,x=>x?.conversation?.id===cid&&x.messages.length===1&&x.messages[0].id===mid);
   await expected("JIA cross-account message denied","/api/jia/conversations",404,other,"POST",{action:"append",conversationId:cid,message:{...message,id:randomUUID()}});
   await expected("JIA cross-account history absent","/api/jia/conversations?ecosystem=PARTNER&conversationId="+cid,200,other,"GET",undefined,x=>x?.conversation===null&&x.messages.length===0);
   await expected("JIA cross-account workspace mutation denied","/api/jia/conversations",404,other,"POST",{action:"update-workspace",conversationId:cid,messageId:mid,workspace:{kind:"notice"}});
  }else{checks.push({id:"JIA persistence and isolation prerequisites",status:"FAIL"});}
  await expected("no foreign commissions","/api/partner/commissions",200,talent,"GET",undefined,x=>x?.commissions?.length===0&&x.totals?.paid===0);
 }else{
  await expected("missing mobility request id","/api/mobility/request",400,talent);
  await expected("unknown mobility request denied","/api/mobility/request?requestId="+randomUUID(),404,talent);
  await expected("Mobility free account cannot open request","/api/mobility/request",403,talent,"POST",{});
  await expected("Mobility institution membership required","/api/institution/mobility/dashboard",403,talent);
  const institutionId=randomUUID(),foreignInstitutionId=randomUUID(),memberId=randomUUID(),programId=randomUUID(),foreignProgramId=randomUUID();
  const member={id:memberId,institutionId,userId:talent.id,role:"VIEWER",active:true};
  const ownInstitution={id:institutionId,name:"QA institution "+run},foreignInstitution={id:foreignInstitutionId,name:"QA foreign institution "+run};
  institutionFixtures.push({institution:ownInstitution,programId,memberId,userId:talent.id},{institution:foreignInstitution,programId:foreignProgramId});
  await check("isolated draft institution fixtures",async()=>{
   const institutions=await db.from("Institution").insert([ownInstitution,foreignInstitution]);assert.equal(institutions.error,null);
   const programs=await db.from("MobilityProgram").insert([{id:programId,institutionId,code:"QA-"+run,name:"QA draft",status:"DRAFT"},{id:foreignProgramId,institutionId:foreignInstitutionId,code:"QA-foreign-"+run,name:"QA foreign draft",status:"DRAFT"}]);assert.equal(programs.error,null);
   const membership=await db.from("InstitutionMember").insert(member);assert.equal(membership.error,null);
  });
  await expected("institution viewer denied","/api/institution/mobility/dashboard",403,talent);
  await check("institution test-only membership becomes active administrator",async()=>{
   const r=await db.from("InstitutionMember").update({role:"INSTITUTION_ADMIN"}).eq("id",memberId).eq("institutionId",institutionId).eq("userId",talent.id).select("id").single();assert.equal(r.error,null);assert.equal(r.data.id,memberId);
  });
  await expected("institution positive dashboard scoped to own draft program","/api/institution/mobility/dashboard",200,talent,"GET",undefined,x=>x?.institutions?.length===1&&x.institutions[0].id===institutionId&&x?.programs?.length===1&&x.programs[0].id===programId&&x.kpis.programCount===1&&x.kpis.committedAmount===0&&x.requests.length===0&&x.allocations.length===0);
  await check("hosted authenticated institution UI scoped to own program",async()=>{
   await authenticatedPage(talent,"/institution/mobility",async page=>{await page.getByText("QA draft",{exact:true}).first().waitFor({timeout:20000});assert.equal(await page.getByText("QA foreign draft",{exact:true}).count(),0);});
  });
  await check("institution membership revoked for same session",async()=>{
   const r=await db.from("InstitutionMember").update({active:false}).eq("id",memberId).eq("institutionId",institutionId).eq("userId",talent.id).select("id").single();assert.equal(r.error,null);assert.equal(r.data.id,memberId);
   assert.equal((await api("/api/institution/mobility/dashboard",talent)).status,403);
  });
  await expected("Mobility admin role required","/api/mobility/admin/providers",403,talent);
  await expected("Mobility admin pass denied","/api/mobility/admin/generate-pass",403,talent,"POST",{});
  await expected("Mobility own provider absent","/api/mobility/partner/me",200,talent,"GET",undefined,x=>x?.provider===null);
  await expected("Mobility programs available","/api/mobility/programs",200,talent,"GET",undefined,x=>Array.isArray(x?.programs));
  await expected("Mobility disbursement malformed","/api/institution/mobility/funding/disburse",400,talent,"POST",{});
  await expected("Events malformed creation rejected","/api/events",400,talent,"POST",{});
  await expected("Events unknown detail denied","/api/events/"+randomUUID(),404);
  await expected("Events unknown ecosystem denied","/api/events/"+randomUUID()+"/ecosystem",404);
  await expected("Events unknown manual payment denied","/api/events/payments/"+randomUUID()+"/manual",404,talent);
  await expected("admin manual payment denied","/api/admin/events/manual-payments",403,talent);
  await expected("public published events","/api/events",200,null,"GET",undefined,x=>Array.isArray(x?.events)&&Array.isArray(x?.featured)&&x.featuredSlots===6&&x.personalized===false&&[...x.events,...x.featured].every(e=>e.status==="PUBLISHED"));
 }
 browser=browser||await openBrowser();
 for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
  const ctx=await hostedContext(viewport);
  try{
   // Anonymous UI checks only. No provider request or outbound side effect.
   // hostedContext already restricts origins and attaches platform access only to preview.
   const page=await ctx.newPage();
   for(const route of config.pages)await check("UI "+viewport.width+" "+route,async()=>{
    // B3 routes may redirect asynchronously on auth resolution. Each page
    // gets a fresh document and isolated storage, never the previous route's router.
    const isolated=bulk==="B3"||bulk==="B2"?await hostedContext(viewport):null;
    const current=isolated?await isolated.newPage():page;
    try{
     // hostedContext installed origin-scoped routing.
     const res=await current.goto(base+route,{waitUntil:"domcontentloaded",timeout:25000});
     assert.ok(res,"Document response missing for "+route);assert.equal(res.status(),200);
     assert.equal(new URL(current.url()).origin,base);
     if(bulk==="B3"&&["/career-brain","/campus","/partner"].includes(route)){
      const gate=current.getByTestId("b3-session-required");
      await gate.waitFor({state:"visible",timeout:15000});
      assert.match(await gate.innerText(),/Connexion requise/);
      assert.equal(await gate.locator("a").getAttribute("href"),"/");
      assert.equal(new URL(current.url()).pathname,route,"Unexpected protected-page redirect");
      if(route==="/partner"){
       const reload=await current.reload({waitUntil:"domcontentloaded",timeout:25000});
       assert.ok(reload);assert.equal(reload.status(),200);
       await gate.waitFor({state:"visible",timeout:15000});
       assert.match(await gate.innerText(),/Espace partenaire/);
       assert.equal(new URL(current.url()).pathname,route);
      }
     }
     if(bulk==="B2"&&["/candidatures/gmail","/recruiter/jobs","/recruiter/ats"].includes(route)){
      const gate=current.getByTestId("b2-session-required");
      await gate.waitFor({state:"visible",timeout:15000});
      assert.match(await gate.innerText(),/Connexion requise/);
      assert.equal(await gate.locator("a").getAttribute("href"),"/");
      assert.equal(new URL(current.url()).pathname,route);
     }
     await current.locator("body").waitFor({state:"visible"});const content=(await current.locator("body").innerText()).trim();assert.ok(content.length>20,"Empty page");
     assert.doesNotMatch(content,/Application error: a client-side exception|Internal Server Error|This page could not be found/i);
    }finally{await closeHostedContext(isolated);}
   });
  }finally{await closeHostedContext(ctx);}
 }
}catch{checks.push({id:"execution prerequisite: protected preview and exact E2E owner",status:"FAIL"});}
finally{
 await browser?.close().catch(()=>{cleanup=false;});
 for(const f of notificationFixtures){
  try{
   const del=await db.from("Notification").delete().eq("id",f.id).eq("userId",f.userId);assert.equal(del.error,null);
   const left=await db.from("Notification").select("id").eq("id",f.id).maybeSingle();assert.equal(left.error,null);assert.equal(left.data,null);
  }catch{cleanup=false;}
 }
 for(const f of institutionFixtures){
  try{
   const current=await db.from("Institution").select("name").eq("id",f.institution.id).maybeSingle();assert.equal(current.error,null);
   if(current.data){assert.equal(current.data.name,f.institution.name);
    if(f.memberId){const d=await db.from("InstitutionMember").delete().eq("id",f.memberId).eq("institutionId",f.institution.id).eq("userId",f.userId);assert.equal(d.error,null);}
    const p=await db.from("MobilityProgram").delete().eq("id",f.programId).eq("institutionId",f.institution.id);assert.equal(p.error,null);
    const d=await db.from("Institution").delete().eq("id",f.institution.id).eq("name",f.institution.name);assert.equal(d.error,null);
   }
   const left=await db.from("Institution").select("id").eq("id",f.institution.id).maybeSingle();assert.equal(left.error,null);assert.equal(left.data,null);
   const program=await db.from("MobilityProgram").select("id").eq("id",f.programId).maybeSingle();assert.equal(program.error,null);assert.equal(program.data,null);
   if(f.memberId){const m=await db.from("InstitutionMember").select("id").eq("id",f.memberId).maybeSingle();assert.equal(m.error,null);assert.equal(m.data,null);}
  }catch{cleanup=false;}
 }
 for(const a of actors){
  try{
   await a.client?.auth.signOut({scope:"local"}).catch(()=>{});
   const got=await db.auth.admin.getUserById(a.authId);
   assert.equal(got.error,null);assert.equal(got.data.user?.email,a.email);assert.equal(got.data.user?.app_metadata?.e2e_ci_run,run);
   if(a.appCreated){
    const own=await db.from("User").select("id,authUserId,email").eq("id",a.id).single();assert.equal(own.error,null);assert.equal(own.data.authUserId,a.authId);assert.equal(own.data.email,a.email);
    if(bulk==="B3"){
     const conversations=await db.from("JiaConversation").select("id").eq("userId",a.id);assert.equal(conversations.error,null);
     const ids=(conversations.data||[]).map(x=>x.id);
     if(ids.length){
      const del=await db.from("JiaConversation").delete().eq("userId",a.id).in("id",ids);assert.equal(del.error,null);
      const remainingMessages=await db.from("JiaConversationMessage").select("id",{count:"exact",head:true}).in("conversationId",ids);assert.equal(remainingMessages.error,null);assert.equal(remainingMessages.count,0);
     }
     const remaining=await db.from("JiaConversation").select("id",{count:"exact",head:true}).eq("userId",a.id);assert.equal(remaining.error,null);assert.equal(remaining.count,0);
    }
    if(bulk==="B2"){
     // Only the disposable actor's exact verified UUID prefix; no global bucket cleanup.
     const storage=db.storage.from("profile-photos-private");
     const listed=await storage.list(a.authId,{limit:100});assert.equal(listed.error,null);
     const names=(listed.data||[]).map(x=>x.name);assert.ok(names.every(x=>/^[0-9a-f-]{36}\.(jpg|png|webp)(\.hero\.png)?$/i.test(x)));
     if(names.length){const removed=await storage.remove(names.map(x=>a.authId+"/"+x));assert.equal(removed.error,null);}
     const residual=await storage.list(a.authId,{limit:100});assert.equal(residual.error,null);assert.equal(residual.data.length,0);
     const delProfile=await db.from("Profile").delete().eq("userId",a.id);assert.equal(delProfile.error,null);
     const remainingProfile=await db.from("Profile").select("id",{count:"exact",head:true}).eq("userId",a.id);assert.equal(remainingProfile.error,null);assert.equal(remainingProfile.count,0);
    }
    const del=await db.from("User").delete().eq("id",a.id).eq("authUserId",a.authId).eq("email",a.email);assert.equal(del.error,null);
    const remains=await db.from("User").select("id").eq("id",a.id).maybeSingle();assert.equal(remains.error,null);assert.equal(remains.data,null);
   }
   const del=await db.auth.admin.deleteUser(a.authId,false);assert.equal(del.error,null);
   const absent=await db.auth.admin.getUserById(a.authId);assert.equal(absent.error?.status,404);assert.ok(!absent.data?.user);
  }catch{cleanup=false;}
 }
}
checks.push({id:"cleanup-confirmed",status:cleanup&&actors.length===(bulk==="B4"?1:2)?"PASS":"FAIL"});
const report={bulk,sha:process.env.GITHUB_SHA,environment:"JOBLY-E2E-HOSTED",deployment:"dpl_HjkKW5w1tVZ67vAvv34U1WJGsSBR",deployedSha:"da669d217976212008d7de7aaa6b9f449b2cd0f2",scope:"real preview API, authenticated browser and anonymous checks; no external delivery, physical device, or visual approval",checks,cleanupVerified:cleanup,passed:checks.filter(x=>x.status==="PASS").length,failed:checks.filter(x=>x.status==="FAIL").length};
await mkdir("artifacts/e2e",{recursive:true});await writeFile("artifacts/e2e/"+bulk.toLowerCase()+"-hosted-runtime.json",JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));if(report.failed)process.exitCode=1;
