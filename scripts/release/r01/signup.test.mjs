// Actual Jobly routes and Supabase SDK inside the disposable Compose network.
// Neither an OTP, a password, a session nor a message body may be logged.
import test from "node:test";
import assert from "node:assert/strict";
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
const environment = {
  NODE_ENV:"production", VERCEL_ENV:"preview", NEXT_PUBLIC_JOBLY_IDENTITY_V2_ENABLED:"true",
  // Required by the unmodified Android preview guard. Never passed to the SDK.
  NEXT_PUBLIC_SUPABASE_URL:"https://ofqqrryamslxoqkklraw.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"fixture-client", SUPABASE_SERVICE_ROLE_KEY:"fixture-api",
  JOBLY_RATE_LIMIT_SECRET:"jobly-ci-ephemeral-only".repeat(2)
};
const mailbox = "http://mailbox:8025/api/v1";
const root = process.cwd();
const modules = new Map();
let exposureChecks = 0;
const local = (url,options={}) => fetch(url,{...options,redirect:"error",signal:AbortSignal.timeout(10000)});

async function waitFor(label, probe, attempts = 60) {
  for (let i=0; i<attempts; i++) {
    try { if (await probe()) return; } catch { /* readiness only */ }
    await pause(1000);
  }
  throw Error("Timed out waiting for " + label);
}

// Local transport replaces only the hosted API gateway. GoTrue validates the
// provider session. The isolated REST role has access to fixture tables only.
function client(url, key, options) {
  assert.ok(url === environment.NEXT_PUBLIC_SUPABASE_URL);
  const admin = key === environment.SUPABASE_SERVICE_ROLE_KEY;
  assert.ok(admin || key === environment.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  return createClient("http://gateway.invalid", key, {...options,global:{fetch:async(input,init) => {
    const req = new Request(input,init);
    const from = new URL(req.url);
    const prefix = admin ? "/rest/v1" : "/auth/v1";
    assert.ok(from.origin === "http://gateway.invalid" && from.pathname.startsWith(prefix+"/"));
    const to = admin ? "http://rest:3000" : "http://auth:9999";
    const headers = new Headers(req.headers);
    if (admin || headers.get("authorization") === "Bearer " + key) headers.delete("authorization");
    headers.delete("apikey");
    const response = await local(to + from.pathname.slice(prefix.length) + from.search, {
      method:req.method, headers, body:req.body ? await req.arrayBuffer() : undefined
    });
    if (!response.ok) {
      const code = await response.clone().json().then(x=>x.error_code || x.code).catch(()=>null);
      console.info("Isolated service",admin ? "PostgREST" : "GoTrue",response.status,
        /^[A-Za-z0-9_]{1,32}$/.test(code || "") ? code : "unclassified");
    }
    return response;
  }}});
}

async function offlineRange(endpoint) {
  assert.match(endpoint,/^https:\/\/api\.pwnedpasswords\.com\/range\/[0-9A-F]{5}$/);
  exposureChecks++;
  return new Response("0".repeat(35)+":0\n");
}

function routeModule(name, parent=root) {
  if (name === "@supabase/supabase-js") return {createClient:client};
  if (name === "next/server") return next;
  if (["node:net","node:crypto"].includes(name)) return require(name);
  const path = resolve(name.startsWith("@/") ? root : parent, name.replace(/^@\//,"").replace(/\.ts$/,"")+".ts");
  assert.ok(path.startsWith(root+"/lib/") || path.startsWith(root+"/app/api/auth/"));
  if (modules.has(path)) return modules.get(path);
  const output = ts.transpileModule(readFileSync(path,"utf8"),{fileName:path,compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true
  }});
  const exported = {};
  modules.set(path,exported);
  compileFunction(output.outputText,["exports","require","process","fetch"],{filename:path})(
    exported, id=>routeModule(id,dirname(path)), {env:environment}, offlineRange);
  return exported;
}

async function request(path,body,token,status=200) {
  const method = body ? "POST" : "GET";
  const headers = new Headers({"x-vercel-forwarded-for":"192.0.2.12","user-agent":"Android Jobly QA"});
  if (body) headers.set("Content-Type","application/json");
  if (token) headers.set("Authorization","Bearer "+token);
  const req = new next.NextRequest("https://ci.example.invalid/api/auth/"+path,{method,headers,body:JSON.stringify(body)});
  const result = await routeModule("app/api/auth/"+path+"/route.ts")[method](req);
  assert.equal(result.status,status,method+" "+path+" status "+result.status);
  if (path === "android-signup" || (path === "username/login" && status === 200)) {
    assert.match(result.headers.get("cache-control") || "",/no-store/);
  }
  return result.json();
}

test("R01 • GoTrue email OTP, Jobly profile, new login and verified session on a private Docker network",
  {timeout:150000},async () => {
    await Promise.all([
      ["GoTrue","http://auth:9999/health"],
      ["Mailpit",mailbox+"/messages"],
      ["mail template","http://template:8080/email.html"],
      ["PostgREST","http://rest:3000/User?select=id&limit=1"]
    ].map(([label,url])=>waitFor(label,async ()=>(await local(url)).ok)));

    const email = "jobly-ci@example.com";
    const password = randomUUID()+"-Jobly9!";
    const messages = async ()=>(await (await local(mailbox+"/messages")).json()).messages;
    assert.equal((await messages()).length,0);
    const started = await request("android-signup",{action:"start",email});
    assert.ok(started.requested === true);
    await waitFor("a single isolated SMTP receipt",async ()=>(await messages()).length>0,20);
    const received = await messages();
    assert.equal(received.length,1);
    assert.ok(received[0].To?.some(recipient=>recipient.Address === email));
    const receipt = await (await local(mailbox+"/message/"+encodeURIComponent(received[0].ID))).json();
    const code = [receipt.HTML,receipt.Text,receipt.Subject]
      .map(value=>/Jobly verification\s+([0-9]{6,10})\b/.exec(value || "")?.[1]).find(Boolean);
    assert.ok(Boolean(code),"No numeric OTP in the intercepted mail");
    console.info("R01 SMTP • a single confirmation received, numeric code present");

    const confirm = {action:"confirm",email,password,code,privacyAccepted:true};
    const verified = await request("android-signup",confirm);
    assert.ok(Boolean(verified.access_token));
    assert.equal(exposureChecks,1);
    const profile = {firstName:"Jobly",lastName:"Test",phone:"000000000",country:"cm",
      username:"jb-ci",email,privacyAccepted:true};
    const completed = await request("complete-signup",profile,verified.access_token);
    assert.ok(completed.ok && completed.username === "JB-CI" && Boolean(completed.userId));
    const initial = await request("identity-status",undefined,verified.access_token);
    assert.ok(initial.userId === completed.userId && initial.hasUsername && !initial.needsSetup);
    console.info("R01 profile • confirmed email mapped to a single Jobly account");

    await request("android-signup",confirm,undefined,401);
    await request("username/login",{username:profile.username,password:"wrong-password"},undefined,401);
    const login = await request("username/login",{username:profile.username,password});
    assert.ok(login.access_token && login.refresh_token && login.access_token !== verified.access_token);
    const current = await request("identity-status",undefined,login.access_token);
    assert.ok(current.userId === completed.userId && current.hasUsername && !current.needsSetup);
    assert.equal(exposureChecks,1);
    console.info("R01 login • replay and incorrect password denied, new provider session verified");
  });
