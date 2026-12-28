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
  // Use both real server modules, replacing only Supabase I/O and rate limiting.
  env.SUPABASE_SECRET_KEY="synthetic-service";
  delete doubles["server-auth"];
  doubles["@supabase/supabase-js"].createClient=(_,key)=>key===env.SUPABASE_SECRET_KEY?db:client;
  db.rpc=async (name,args)=>{
    assert.equal(name,"register_jobly_device_session");
    assert.equal(args.p_auth_user_id,user.id);
    assert.equal(args.p_device_label,"Android");
    state.deviceChecked=true;
    return {data:{allowed:!state.deviceDenied},error:state.rpcFailure};
  };
  state.me=t=>load("app/api/me/route.ts").GET(new Request("https://jobly.example.invalid/api/me",{
    headers:{authorization:"Bearer "+t,"user-agent":"Android"}
  }));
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


test("Password login, /me and server role with existing profile", async()=>{
  for(const role of ["TALENT","RECRUITER"]){
    const f=fixture();
    f.row.role=role;
    f.row.privacyAcceptedAt=new Date().toISOString();
    f.user.app_metadata.provider="email";
    const r=await f.post("android-login",{username:" "+email.toUpperCase()+" ",password:" exact ",role:"ADMIN"});
    assert.equal(r.status,200);
    assert.deepEqual(f.attempt,{email,password:" exact "});
    const me=await f.me((await r.json()).access_token);
    assert.equal(me.status,200);
    assert.match(me.headers.get("cache-control"),/no-store/);
    const body=await me.json();
    assert.equal(body.user.role,role);
    assert.equal(body.user.authUserId,id);
    assert.equal(body.capabilities.canSwitchAdmin,false);
    assert.equal(f.deviceChecked,true);
    assert.equal(f.patch,undefined);
  }
});
test("Distinguish credential rejection, /me rejection and device registration failure without leaking identity",async()=>{
  for(const reason of ["password","expired","devices","rpc"]){
    const f=fixture();
    const r=await f.post("android-login",{username:email,password:reason==="password"?"x":" exact "});
    if(reason==="password"){
      assert.equal(r.status,401);
      assert.deepEqual(await r.json(),{ok:false});
      assert.equal(f.deviceChecked,undefined);
      continue;
    }
    assert.equal(r.status,200);
    f.deviceDenied=reason==="devices";
    f.rpcFailure=reason==="rpc";
    const me=await f.me(reason==="expired"?"stale":(await r.json()).access_token);
    assert.equal(me.status,reason==="rpc"?500:401);
    assert.equal(!!f.deviceChecked,reason!=="expired");
    const body=await me.json();
    assert.equal(body.user,undefined);
    assert.equal(JSON.stringify(body).includes(email),false);
    assert.equal(f.patch,undefined);
  }
});
