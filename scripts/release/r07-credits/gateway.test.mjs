// Real gateway, plan resolver, isolated PostgREST and PostgreSQL RPC.
// Identity, profile, recommendation copy and provider boundaries are fixtures.
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { compileFunction } from "node:vm";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import ts from "typescript";
import { createClient } from "@supabase/supabase-js";

const require = createRequire(import.meta.url);
const next = require("next/server");
const root = process.cwd();
const users = new Map();

let rpcCount=0, providerCalls=0, operation;
const env={NODE_ENV:"production",NEXT_PUBLIC_SUPABASE_URL:"https://ai.invalid",NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"fixture"};
const localResponse=()=>Response.json({ok:true,provider:"SIMULATED",model:"fixture",output:{reply:"synthetic advice"}});
const provider=async (url,options)=>{
  assert.equal(url,"https://ai.invalid/functions/v1/ai-core");
  assert.equal(options.method,"POST");
  assert.equal(options.redirect,"error");
  providerCalls++;
  return operation ? operation() : localResponse();
};
async function localRest(input, init) {
  const req = new Request(input, init);
  const url = new URL(req.url);
  assert.equal(url.origin, "http://gateway.invalid");
  assert.ok(url.pathname.startsWith("/rest/v1/"));
  const path = url.pathname.slice("/rest/v1".length);
  if(path==="/rpc/reserve_ai_credit") rpcCount++;
  const headers = new Headers(req.headers);
  headers.delete("authorization");
  headers.delete("apikey");
  return fetch("http://rest:3000" + path + url.search, {
    method: req.method, headers, body: req.body ? await req.arrayBuffer() : undefined,
    redirect: "error", signal: AbortSignal.timeout(10000),
  });
}
const db = createClient("http://gateway.invalid", "fixture", {
  global: { fetch: localRest },
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
async function query(promise) {
  const { data, error } = await promise;
  if (error) throw new Error("Isolated SQL query failed " + error.code);
  return data;
}

const adapters = new Map([
  [resolve("lib/server-auth.ts"), {
    adminClient: () => db,
    getAuthUser: async req => users.get(req.headers.get("x-ci-identity")) ?? null,
    ensureUser: async (_, auth) => auth,

  }],
  [resolve("lib/jiaContext.ts"),{buildJiaContext:async()=>({context:{
    profile:{},skills:[],experiences:[],memory:[],behavior:{eventCount:0,consented:true}
  }})}],
  [resolve("lib/jia/subscriptionNudge.ts"),{maybeCreateJiaUpgradeNudge:async()=>null}]
]);

function moduleFor(name, parent = root) {
  if (name === "next/server") return next;
  if (name === "node:crypto") return require(name);
  const path = resolve(parent, name.replace(/\.ts$/, "") + ".ts");
  if (adapters.has(path)) return adapters.get(path);
  assert.ok(path.startsWith(root + "/lib/") || path.startsWith(root + "/app/api/"));
  const output = ts.transpileModule(readFileSync(path, "utf8"), {
    fileName: path, compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
    },
  });
  const exported = {};
  adapters.set(path, exported);
  compileFunction(output.outputText, ["exports", "require", "process", "fetch"], { filename: path })(
    exported, id => moduleFor(id, dirname(path)), {env},
    provider,
  );
  return exported;
}

before(async () => {
  for (let attempt = 0; attempt < 60; attempt++) {
    const probe = await db.from("AiUsage").select("id").limit(1);
    if (!probe.error) break;
    if (attempt === 59) throw Error("PostgREST not ready");
    await pause(500);
  }

});
const {runAiGateway}=moduleFor("lib/aiGateway");
async function account(role="TALENT",bonus=30) {
  const id=randomUUID();
  const stored=await query(db.from("User").insert({
    id,role,authUserId:id,privacyAcceptedAt:new Date(Date.now()-10000).toISOString(),
    aiWelcomeCredits:bonus,aiWelcomeGrantedAt:new Date(Date.now()-5000).toISOString()
  }).select("id,role,privacyAcceptedAt").single());
  users.set(id,stored);
  return id;
}
const entries=id=>query(db.from("AiUsage").select("*").eq("userId",id));
const invoke=(id,goal="qa")=>runAiGateway(new next.NextRequest("https://jobly.invalid/api/ai/LEARNING",{
  method:"POST",headers:{"x-ci-identity":id,authorization:"Bearer fixture"}
}),"LEARNING",{goal});

test("No configuration means no reservation or provider call",async()=>{
  const id=await account();
  const calls=rpcCount, before=providerCalls;
  const key=env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  try{
    delete env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    assert.equal((await invoke(id)).status,500);
  }finally{env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=key}
  assert.equal(calls,rpcCount);
  assert.equal(before,providerCalls);
  assert.deepEqual(await entries(id),[]);
});

test("Timeout, refusal, invalid payload and unusable output release only provisional credits",async()=>{
  const id=await account();
  for(const fail of [
    ()=>{throw Error("Offline")},
    ()=>new Response("",{status:503}),
    ()=>new Response("not json"),
    ()=>Response.json({ok:true,provider:"SIMULATED",output:{}}),
    ()=>Response.json({ok:false}),
    ()=>Response.json({ok:true,provider:"SIMULATED",userId:randomUUID(),output:{reply:"another identity"}})
  ]){
    operation=fail;
    try{assert.equal((await invoke(id)).status,502)}
    finally{operation=null}
    assert.deepEqual(await entries(id),[]);
  }
  const result=await invoke(id);
  assert.equal(result.ok,true);
  assert.equal(result.credits,2);
  assert.equal(result.remaining,28);
  assert.equal((await entries(id))[0].provider,"SIMULATED");
});

test("A repeated failed attempt cannot erase a successful debit or an older pending reservation",async()=>{
  const id=await account();
  assert.equal((await invoke(id)).ok,true);
  assert.equal((await invoke(id)).remaining,28);
  const saved=await entries(id);
  assert.equal(saved.length,1);
  operation=()=>new Response("",{status:502});
  try{
    assert.equal((await invoke(id)).status,502);
    assert.deepEqual(await entries(id),saved);
    await query(db.from("AiUsage").update({provider:"RESERVED",model:"reservation-v1"}).eq("id",saved[0].id));
    assert.equal((await invoke(id)).status,502);
    const after=await entries(id);
    assert.equal(after.length,1);
    assert.equal(after[0].id,saved[0].id);
    assert.equal(after[0].provider,"RESERVED");
  }finally{operation=null}
});

test("Active and expired plans, account roles and promotions agree with Jobly entitlements",async()=>{
  for(const [role,plan,amount] of [["TALENT","FREE",28],["RECRUITER","PRO",298]]){
    const id=await account(role);
    const future=new Date(Date.now()+86400000).toISOString(), past=new Date(Date.now()-86400000).toISOString();
    await query(db.from("Subscription").insert([
      {userId:id,productType:"RECRUITER",planCode:"PRO",status:"ACTIVE",currentPeriodEnd:future},
      {userId:id,productType:"TALENT",planCode:"PREMIUM",status:"ACTIVE",currentPeriodEnd:past}
    ]));
    assert.equal((await invoke(id)).remaining,amount);
    assert.equal((await entries(id))[0].planCode,plan);
    if(role==="TALENT"){
      await query(db.from("PromoRedemption").insert({userid:id,producttype:"TALENT",grantedplan:"PRO",startsat:past,endsat:future}));
      assert.equal((await invoke(id,"again")).remaining,296);
    }
  }
});

test("Concurrent requests at the quota boundary cannot spend the same two credits twice",async()=>{
  const id=await account("TALENT",2);
  const before=providerCalls;
  const replies=await Promise.all([invoke(id,"first"),invoke(id,"second")]);
  assert.equal(replies.filter(x=>x.ok).length,1);
  assert.equal(replies.filter(x=>x.status===429).length,1);
  assert.equal(providerCalls,before+1);
  const history=await entries(id);
  assert.equal(history.length,1);
  assert.equal(history[0].credits,2);
});

test("A concurrent provider success settles once even if the first attempt failed", {timeout:30000},async()=>{
  const id=await account("TALENT",2);
  const entered=Promise.withResolvers(), second=Promise.withResolvers(), finish=Promise.withResolvers();
  const before=providerCalls;
  let i=0;
  operation=async()=>{
    if(i++===0){
      entered.resolve();
      await second.promise;
      return new Response("",{status:503});
    }
    second.resolve();
    await finish.promise;
    return localResponse();
  };
  try{
    const first=invoke(id);
    await entered.promise;
    const other=invoke(id);
    assert.equal((await first).status,502);
    assert.equal((await entries(id)).length,0);
    finish.resolve();
    const winner=await other;
    assert.ok(winner.ok);
    assert.equal(winner.remaining,0);
    assert.equal(providerCalls,before+2);
    const history=await entries(id);
    assert.equal(history.length,1);
    assert.equal(history[0].provider,"SIMULATED");
    assert.equal(history[0].credits,2);
  }finally{operation=null;finish.resolve();second.resolve()}
});

test("A concurrent local fallback cannot erase the generated answer or create a debit", {timeout:30000},async()=>{
  for(const localFirst of [false,true]){
    const id=await account("TALENT",2);
    const entered=Promise.withResolvers(),second=Promise.withResolvers(),finish=Promise.withResolvers();
    let i=0;
    const fallback=()=>Response.json({ok:true,provider:"DETERMINISTIC",model:"local",output:{reply:"rule-based"}});
    operation=async()=>{
      if(i++===0){
        entered.resolve();await second.promise;
        return localFirst?fallback():localResponse();
      }
      second.resolve();await finish.promise;
      return localFirst?localResponse():fallback();
    };
    try{
      const first=invoke(id);
      await entered.promise;
      const other=invoke(id);
      const one=await first;
      finish.resolve();
      const two=await other;
      const [local,paid]=localFirst?[one,two]:[two,one];
      assert.equal(local.provider,"DETERMINISTIC");
      assert.equal(local.credits,0);
      assert.equal(paid.provider,"SIMULATED");
      assert.equal(paid.credits,2);
      const history=await entries(id);
      assert.equal(history.length,1);
      assert.equal(history[0].provider,"SIMULATED");
      assert.equal(history[0].credits,2);
    }finally{operation=null;finish.resolve();second.resolve()}
  }
});

test("Consent refused before reservation, then withdrawn after identity loading",async()=>{
  const id=await account();
  const calls=rpcCount,before=providerCalls;
  const initial=users.get(id);
  users.set(id,{...initial,privacyAcceptedAt:null});
  assert.equal((await invoke(id)).status,403);
  assert.equal(rpcCount,calls);
  users.set(id,initial);
  await query(db.from("User").update({privacyAcceptedAt:null}).eq("id",id));
  assert.equal((await invoke(id)).status,403);
  assert.equal(rpcCount,calls+1);
  assert.deepEqual(await entries(id),[]);
  assert.equal(providerCalls,before);
});

test("A different account cannot authorize the same internal usage",async()=>{
  const id=await account();
  const before=providerCalls;
  await query(db.from("User").update({authUserId:randomUUID()}).eq("id",id));
  assert.equal((await invoke(id)).status,403);
  assert.equal(providerCalls,before);
  assert.deepEqual(await entries(id),[]);
});
