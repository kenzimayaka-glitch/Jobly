// Only synthetic identities and an in-memory provider. No network or project credentials.
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {compileFunction} from "node:vm";
import {createRequire} from "node:module";
import ts from "typescript";
const builtin=createRequire(import.meta.url);
const issuer="https://ofqqrryamslxoqkklraw.supabase.co";
const email="fixture_01@example.invalid";
const id="d8489d15-a8ad-49be-923c-48768bf22a4b";
const claims=(method="oauth")=>"test."+Buffer.from(JSON.stringify({
  sub:id,session_id:"d8bd20a2-66d9-4fbc-ab21-95f384e8d54b",amr:[{method}]
})).toString("base64url")+".test";
const token=claims();
const compiled=new Map();
function build(path){
  if (!compiled.has(path)) {
    const input=readFileSync(path,"utf8");
    const {outputText}=ts.transpileModule(input,{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022}});
    compiled.set(path,compileFunction(outputText,["exports","require","fetch","process"]));
  }
  return compiled.get(path);
}
function fixture(){
  const row={id,email,username:"JB-FIXTURE",role:"TALENT",authUserId:id};
  const user={id,email,email_confirmed_at:new Date().toISOString(),created_at:new Date(Date.now()-20000).toISOString(),
    app_metadata:{provider:"google"},identities:[{provider:"google",user_id:id,identity_data:{email_verified:true,email}}]};
  const session={user,access_token:token,refresh_token:"refresh-synthetic",expires_in:3600,provider_token:"omitted"};
  const state={row,user,session,loggedOut:0,blocked:false,rows:[row],calls:[],sent:0,changed:0};
  const env={NEXT_PUBLIC_SUPABASE_URL:issuer,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"test",
    VERCEL_ENV:"preview",NEXT_PUBLIC_JOBLY_IDENTITY_V2_ENABLED:"true",
    NEXT_PUBLIC_JOBLY_RECOVERY_CODE_ENABLED:"true",JOBLY_RECOVERY_SECRET:"fixture".repeat(8)};
  const db={
    auth:{admin:{
      async signOut(t,scope){assert.equal(scope,"local");state.loggedOut++;return {error:null}},
      async getUserById(uid){assert.equal(uid,id);return {data:{user}}},
    }},
    from(table) {
      let entries=table==="User"?state.rows.slice():[];
      return {
        select(){return this},eq(k,v){entries=entries.filter(r=>r[k]===v);return this},
        ilike(k,v){entries=entries.filter(r=>r[k]?.toLowerCase()===v.replaceAll("\\_","_").toLowerCase());return this},
        is(k,v){return this.eq(k,v)},limit(n){return {data:entries.slice(0,n)}},
        maybeSingle(){return {data:entries[0]||null,error:entries.length>1}},
        update(values){if(table==="User")state.patch=values;return this},
        insert(values){if(table==="User")state.patch=values;return {error:null,select(){return {single(){return {data:values}}}}}}
      };
    }
  };
  const client={auth:{
    async getUser(t){return {data:{user:t===session.access_token?user:null}}},
    async signInWithPassword(data){state.attempt=data;return data.email===email&&data.password===" exact "?
      {data:{user,session}}:{error:{code:"invalid_credentials"},data:{session:null,user:null}}},
    async signInWithOtp(args){assert.equal(args.email,email);state.sent++;return {}},
    async resetPasswordForEmail(address){assert.equal(address,email);state.sent++;return {}},
    async verifyOtp(args){return args.token==="010203"&&args.email===email?{data:{session,user}}:{error:{code:"bad_code"},data:{}}},
    async updateUser(){state.changed++;return {data:{user}}},
    async setSession(){return {data:{user}}},
    async signOut(){state.loggedOut++;return {}}
  }};
  const response={json(body,init){
    const r=Response.json(body,init);
    r.cookies={set(k,v){r.proof=v}};
    return r;
  }};
  const doubles={
    "next/server":{NextResponse:response},
    "@supabase/supabase-js":{createClient(){return client}},
    "server-auth":{adminClient:()=>db,getAuthUser:async r=>r.headers.get("authorization")==="Bearer "+session.access_token?user:null},
    "server-security":{enforceApiRateLimit:async()=>state.blocked?response.json({},{status:429}):null,
       hashRateLimitSubject:()=>"synthetic"},
    "pwnedPasswords":{assertPasswordNotPwned:async()=>{}},
    "managed-activation-policy":{MANAGED_ACTIVATION_ENABLED:true}
  };
  async function isolatedFetch(url,options){
    assert.equal(options.redirect,"error");
    const grant=JSON.parse(options.body);state.calls.push(grant);
    if(url===issuer+"/auth/v1/token?grant_type=pkce"&&grant.auth_code==="test-code"&&grant.code_verifier==="v".repeat(43))
      return Response.json(session);
    if(url===issuer+"/auth/v1/token?grant_type=refresh_token"&&grant.refresh_token===session.refresh_token){
      session.refresh_token += "-rotated";
      return Response.json(session);
    }
    return Response.json({},{status:400});
  }
  const cache=new Map();
  function load(name){
    if(name.startsWith("node:"))return builtin(name);
    const base=name.replace(/^.*\//,"");
    if(doubles[name]||doubles[base])return doubles[name]||doubles[base];
    const path=name==="../username/login/route"?"app/api/auth/username/login/route.ts":
      name.startsWith("app/")?name:"lib/"+base+".ts";
    if(!cache.has(path)){
      const out={};
      build(path)(out,load,isolatedFetch,{env});cache.set(path,out);
    }
    return cache.get(path);
  }
  state.post=async (name,body,bearer="",proof="")=>{
    const origin="https://jobly.example.invalid";
    const req=new Request(origin+"/api/auth/"+name,{method:"POST",headers:{
      origin,"content-type":"application/json",authorization:"Bearer "+bearer
    },body:JSON.stringify(body)});
    req.nextUrl={origin};req.cookies={get:()=>({value:proof})};
    return load("app/api/auth/"+name+"/route.ts").POST(req);
  };
  return state;
}

test("Email comparison ignores case without interpreting underscores or trimming the secret",async()=>{
  const f=fixture();
  const r=await f.post("android-login",{username:" "+email.toUpperCase()+" ",password:" exact ",role:"ADMIN"});
  assert.equal(r.status,200);assert.equal((await r.json()).access_token,token);
  assert.deepEqual(f.attempt,{email,password:" exact "});
  assert.match(r.headers.get("cache-control"),/no-store/);
  assert.equal(f.patch,undefined);
});
test("An existing legacy handle still authenticates through the previous username checks",async()=>{
  const f=fixture();
  assert.equal((await f.post("android-login",{username:f.row.username,password:" exact "})).status,200);
});
test("Unknown user, bad password, conflicting UUID, pending activation and ambiguous match fail uniformly",async()=>{
  for(const cause of ["unknown","password","conflict","pending","ambiguous"]){
    const f=fixture();
    if(cause==="conflict")f.row.authUserId="other";
    if(cause==="pending")f.user.app_metadata.jobly_activation_pending=true;
    if(cause==="ambiguous")f.rows.push({...f.row,id:"other",authUserId:null});
    const r=await f.post("android-login",{username:cause==="unknown"?"other@example.invalid":email,
      password:cause==="password"?"bad":" exact "});
    assert.equal(r.status,401);assert.deepEqual(await r.json(),{ok:false});assert.equal(f.patch,undefined);
  }
});
test("Login honours throttling before the provider request",async()=>{
  const f=fixture();f.blocked=true;
  assert.equal((await f.post("android-login",{username:email,password:" exact "})).status,429);
  assert.equal(f.attempt,undefined);
});
test("Google authorize uses fixed issuer/callback, PKCE S256 and no Gmail scope",async()=>{
  const f=fixture(),state="a".repeat(43),challenge="b".repeat(43);
  const r=await f.post("android-session",{action:"start",state,challenge,redirect_to:"https://else.invalid/"});
  const url=new URL((await r.json()).url);
  assert.equal(url.origin,issuer);assert.equal(url.pathname,"/auth/v1/authorize");
  assert.deepEqual(Object.fromEntries(url.searchParams),{provider:"google",redirect_to:"com.jobly.android://oauth/callback?state="+state,
    code_challenge:challenge,code_challenge_method:"s256"});
  assert.equal((await f.post("android-session",{action:"start",state:"",challenge})).status,400);
});
test("PKCE exchange checks verifier, provider token and Google proof, refresh rotates and logout is local",async()=>{
  const f=fixture(),body={action:"exchange",code:"test-code",verifier:"v".repeat(43)};
  assert.equal((await f.post("android-session",{...body,verifier:"x".repeat(43)})).status,401);
  const granted=await f.post("android-session",body);
  assert.equal(granted.status,200);
  assert.deepEqual(Object.keys(await granted.json()).sort(),["access_token","expires_in","refresh_token"]);
  assert.deepEqual(await (await f.post("android-google",{},token)).json(),{email,needsSetup:false});
  const refresh={action:"refresh",refresh_token:f.session.refresh_token};
  const rotated=await f.post("android-session",refresh);
  assert.equal(rotated.status,200);
  const next=await rotated.json();
  assert.notEqual(next.refresh_token,refresh.refresh_token);
  assert.equal(next.refresh_token,f.session.refresh_token);
  assert.equal((await f.post("android-session",refresh)).status,401);
  refresh.refresh_token=next.refresh_token;
  assert.equal((await f.post("android-session",{action:"logout"},token)).status,200);
  assert.equal(f.loggedOut,1);
  f.user.app_metadata.jobly_managed_v2=true;
  assert.equal((await f.post("android-session",refresh)).status,401);
  assert.equal(f.loggedOut,2);
});
test("OAuth never claims a legacy row or trusts an unverified Google identity or another sign-in method",async()=>{
  for(const cause of ["legacy","unverified","different","managed","password"]){
    const f=fixture();
    if(cause==="legacy")f.row.authUserId=null;
    if(cause==="unverified")f.user.identities[0].identity_data.email_verified=false;
    if(cause==="different")f.user.identities[0].identity_data.email="different@example.invalid";
    if(cause==="managed")f.user.app_metadata.jobly_managed_v2=true;
    if(cause==="password")f.session.access_token=claims("password");
    assert.equal((await f.post("android-google",{},f.session.access_token)).status,401);
    assert.equal(f.patch,undefined);
  }
});
test("Google first profile requires privacy consent, no password or email OTP, no local role grant",async()=>{
  const f=fixture();f.rows=[];
  assert.deepEqual(await (await f.post("android-google",{},token)).json(),{email,needsSetup:true});
  const fields={email,firstName:"Test",lastName:"Fixture",username:"JB-FIXTURE",country:"CM",phone:"000000000",role:"ADMIN"};
  assert.equal((await f.post("complete-signup",fields,token)).status,400);
  assert.equal((await f.post("complete-signup",{...fields,privacyAccepted:true},token)).status,200);
  assert.equal(f.patch.authUserId,id);assert.equal(f.patch.role,undefined);assert.equal(f.sent,0);
});
test("Signup uses email OTP and requires consent before setting a new password",async()=>{
  const f=fixture();f.rows=[];f.user.app_metadata.provider="email";f.user.identities=[{provider:"email"}];
  assert.equal((await f.post("android-signup",{email,action:"start"})).status,200);
  const fields={email,action:"confirm",code:"010203",password:"synthetic!81"};
  assert.equal((await f.post("android-signup",fields)).status,400);
  assert.equal((await f.post("android-signup",{...fields,privacyAccepted:true,code:"000000"})).status,401);
  assert.equal(f.changed,0);
  assert.equal((await f.post("android-signup",{...fields,privacyAccepted:true})).status,200);
  assert.equal(f.changed,1);
});
test("Recovery preserves a generic challenge and requires verified proof for a password reset",async()=>{
  const f=fixture();f.row.email=email.toUpperCase();
  const begin=address=>f.post("recovery",{action:"request",mode:"password",email:address});
  const good=await begin(email),missing=await begin("missing_01@example.invalid");
  assert.equal(good.status,200);assert.equal(missing.status,200);
  assert.equal(good.proof.length,missing.proof.length);assert.deepEqual(await good.json(),await missing.json());assert.equal(f.sent,1);
  assert.equal((await f.post("recovery",{action:"verify",code:"010203"},"",missing.proof)).status,400);
  assert.equal((await f.post("recovery",{action:"verify",code:"000000"},"",good.proof)).status,400);
  const grant=await f.post("recovery",{action:"verify",code:"010203"},"",good.proof);
  assert.equal(grant.status,200);
  const reset={action:"reset",password:"synthetic!81",confirmation:"synthetic!81"};
  assert.equal((await f.post("recovery",reset,"",good.proof)).status,401);
  assert.equal((await f.post("recovery",reset,"",grant.proof)).status,200);assert.equal(f.changed,1);
});
