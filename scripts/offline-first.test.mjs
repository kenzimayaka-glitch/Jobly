import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("device session guard verifies Supabase tokens before enforcing three-device cap", async () => {
  const auth = await read("lib/server-auth.ts");
  assert.match(auth, /auth\.getUser\(token\)/);
  assert.match(auth, /register_jobly_device_session/);
  assert.match(auth, /allowed\?: boolean/);
  assert.match(auth, /\.allowed === false/);
  assert.match(auth, /x-jobly-device-id/);
});

test("production session migrations restrict registry tables and functions to service_role", async () => {
  const base = await read("supabase/migrations/20261106074143_jobly_offline_first_device_sessions.sql");
  const guard = await read("supabase/migrations/20261106075217_jobly_device_session_reuse_guard.sql");
  const throttle = await read("supabase/migrations/20261106083307_jobly_device_session_activity_throttle.sql");
  assert.match(base, /enable row level security/i);
  assert.match(base, /revoke all on table public\."UserDeviceSession" from public, anon, authenticated/i);
  assert.match(base, /grant all on table public\."UserDeviceSession" to service_role/i);
  assert.match(base, /ranked\.position > 3/);
  assert.match(base, /order by "createdAt" desc/);
  assert.match(guard, /auth\.sessions/);
  assert.match(throttle, /interval '5 minutes'/);
});

test("public visitors with no Supabase session are not marked offline while the browser is online", async () => {
  const coordinator = await read("components/OfflineCoordinator.tsx");
  const noSessionBranch = coordinator.match(/if \(!data\.session\?\.access_token \|\| !authUserId\) \{([\s\S]*?)\n\s*\}/);
  assert.ok(noSessionBranch, "the unauthenticated visitor branch must remain explicit");
  assert.match(noSessionBranch[1], /setConnectivity\(navigator\.onLine \? "online" : "offline"\)/);
  assert.doesNotMatch(noSessionBranch[1], /setConnectivity\("offline"\)/);
});

test("service worker never caches API/auth data or private page HTML as the homepage", async () => {
  const sw = await read("public/sw.js");
  assert.match(sw, /url\.pathname\.startsWith\("\/api\/"\)/);
  assert.match(sw, /url\.pathname\.startsWith\("\/auth\/"\)/);
  assert.match(sw, /precachePublic\(cache,path\)/);
  assert.match(sw, /credentials:"omit"/);
  assert.match(sw, /!response\.redirected/);
  assert.match(sw, /response\.url === expectedUrl/);
  assert.match(sw, /Response\.redirect\(new URL\("\/offline"/);
  assert.match(sw, /precacheOfflineWorkspace/);
  assert.doesNotMatch(sw, /cache\.put\("\/", copy\);\s*\}\s*return response;\s*\}\)\s*\.catch/);
});

test("offline snapshots are encrypted, expire, and are bound to the authenticated account", async () => {
  const store = await read("lib/offline-store.ts");
  assert.match(store, /AES-GCM/);
  assert.match(store, /generateKey\(\{ name: "AES-GCM", length: 256 \}, false/);
  assert.match(store, /MAX_OFFLINE_DAYS = 7/);
  assert.match(store, /expectedAuthUserId && snapshot\.authUserId !== expectedAuthUserId/);
  assert.match(store, /saveOfflineDocument/);
});

test("offline bootstrap requires an explicit request and returns a seven-day private snapshot", async () => {
  const route = await read("app/api/offline/bootstrap/route.ts");
  assert.match(route, /x-jobly-offline-bootstrap/);
  assert.match(route, /OFFLINE_DAYS = 7/);
  assert.match(route, /authUserId: authUser\.id/);
  assert.match(route, /Cache-Control.*no-store, private/);
  assert.match(route, /RecruiterProfile/);
  assert.match(route, /Partner/);
});

test("offline sync is account-bound, deduplicated, and limited to safe operations", async () => {
  const route = await read("app/api/offline/sync/route.ts");
  assert.match(route, /body\.userId !== user\.id/);
  assert.match(route, /OfflineSyncReceipt/);
  assert.match(route, /type ReceiptClaim/);
  assert.match(route, /"busy"/);
  assert.match(route, /lt\("createdAt", staleBefore\)/);
  assert.match(route, /id: operation\.id/);
  assert.match(route, /profile\.update/);
  assert.match(route, /application\.prepare/);
  assert.match(route, /recruiter\.job-draft/);
  assert.match(route, /status: "draft"/);
  assert.doesNotMatch(route, /status:\s*"published"/);
});

test("backup archive encrypts exports and validates integrity on restore", async () => {
  const settings = await read("app/settings/page.tsx");
  const backup = await read("app/api/account/backup/route.ts");
  assert.match(settings, /PBKDF2-SHA256/);
  assert.match(settings, /AES-256-GCM/);
  assert.match(settings, /KDF_ITERATIONS = 310_000/);
  assert.match(backup, /timingSafeEqual/);
  assert.match(backup, /applicationHistory: "preserved-without-replay"/);
});

test("CV backup export and restore are bounded and use the private talent-cvs bucket", async () => {
  const route = await read("app/api/account/backup/files/cv/route.ts");
  assert.match(route, /talent-cvs/);
  assert.match(route, /12 \* 1024 \* 1024/);
  assert.match(route, /authUser = await getAuthUser\(request\)/);
});

test("shared profile API uses the same device-session enforcement as other APIs", async () => {
  const route = await read("app/api/profile/route.ts");
  assert.match(route, /from "@\/lib\/server-auth"/);
  assert.doesNotMatch(route, /async function getAuthUser/);
});


test("LOT-15 reconnect revalidates freshness before preparing applications", async () => {
  const { default: ts } = await import("typescript");
  const { runInNewContext } = await import("node:vm");
  const { resolveEffectivePublicationDate } = await import("../supabase/functions/_shared/job-freshness.ts");
  const fixedNow = "2026-11-02T12:00:00.000Z";
  const source = await read("app/api/offline/sync/route.ts");
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const module = { exports: {} };
  let writes = 0;
  let offer = { id: "job", isActive: true, applicationReady: true, sourcePublishedAt: "2026-08-01T00:00:00Z", createdAt: "2026-11-01T00:00:00Z", deadline: null };
  const db = { from(name) {
    const chain = { select() { return chain; }, eq() { return chain; }, order() { return chain; }, limit() { return chain; },
      maybeSingle() { return Promise.resolve({ data: name === "Job" ? offer : name === "RecruiterJob" ? { ...offer, status: "published" } : null, error: null }); },
      insert() { return Promise.resolve({ error: null }); },
      update() { return chain; },
      upsert() { if (name === "Application") writes++; return Promise.resolve({ error: null }); },
      then(resolve, reject) { return Promise.resolve({ data: null, error: null }).then(resolve, reject); }
    }; return chain;
  }};
  runInNewContext(outputText, { module, exports: module.exports, Date, JSON, require(name) {
    if (name === "next/server") return { NextResponse: Response };
    if (name === "@/lib/server-auth") return { adminClient: () => db, ensureUser: async () => ({ id: "user" }), getAuthUser: async () => ({ id: "auth" }), newId: () => "synthetic" };
    if (name.endsWith("/job-freshness")) return { resolveEffectivePublicationDate: (input) => resolveEffectivePublicationDate({ ...input, now: fixedNow }) };
    throw new Error("Unexpected import " + name);
  }});
  const submit = async (payload) => (await module.exports.POST(new Request("https://jobly.test/api/offline/sync", { method: "POST",
    body: JSON.stringify({ userId: "user", operations: [{ id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", type: "application.prepare", payload }] })
  }))).json();
  let result = await submit({ jobId: "job" });
  assert.equal(result.failed.length, 1); assert.match(result.failed[0].message, /expirée/); assert.equal(writes, 0);
  offer = { ...offer, sourcePublishedAt: "2026-10-20T00:00:00Z", deadline: "2026-11-01T00:00:00Z" };
  result = await submit({ jobId: "job" });
  assert.equal(result.failed.length, 1); assert.equal(writes, 0);
  offer = { ...offer, deadline: null };
  result = await submit({ jobId: "job" });
  assert.equal(result.applied.length, 1); assert.equal(writes, 1);
  offer = { ...offer, createdAt: "2026-11-03T00:00:00Z" };
  result = await submit({ recruiterJobId: "job" });
  assert.equal(result.failed.length, 1); assert.equal(writes, 1);
  offer = { ...offer, createdAt: "2026-10-20T00:00:00Z" };
  result = await submit({ recruiterJobId: "job" });
  assert.equal(result.applied.length, 1); assert.equal(writes, 2);
});


test("B8 cache admission runs real service worker functions against redirects, private and wildcard Vary", async () => {
  const { runInNewContext } = await import("node:vm");
  const origin = "https://jobly.test";
  const ctx = {self:{location:{origin},addEventListener(){}}, URL};
  runInNewContext(await read("public/sw.js"),ctx);
  const expected=origin+"/offline";
  const response=(headers={},overrides={})=>({ok:true,type:"basic",url:expected,redirected:false,headers:new Headers(headers),...overrides});
  assert.equal(ctx.cacheable(response(),expected),true);
  for(const r of [response({"Vary":"*"}),response({"Vary":"Cookie"}),response({"Vary":"Authorization"}),response({"Cache-Control":"private"}),response({"Cache-Control":"no-store"}),response({"Set-Cookie":"synthetic"}),response({}, {redirected:true}),response({}, {url:origin+"/dashboard"}),response({}, {type:"opaque"}),response({}, {ok:false})]) assert.equal(ctx.cacheable(r,expected),false);
  for(const path of ["/api/profile","/auth/callback","/dashboard","/private-cv.pdf","/_next/static/x.js?token=synthetic"]) assert.equal(ctx.publicAsset(new URL(path,origin)),false);
});

test("B8 offline CV guard checks owner, expiry and session after asynchronous read",async()=>{
  const page=await read("app/offline/page.tsx");
  const start=page.indexOf("const pdf = await getOfflineDocument(snapshot.userId);");
  const end=page.indexOf("URL.createObjectURL(pdf)",start);
  assert.ok(start>=0 && end>start);
  const guard=page.slice(start,end);
  for(const invariant of ["getSession()","g !== generation.current","owner.current !== authUserId","session?.user.id !== authUserId","Date.parse(snapshot.expiresAt) <= Date.now()"]) assert.ok(guard.includes(invariant),invariant);
});


test("B8 service worker bypasses private requests and never returns cached private navigation",async()=>{
  const {runInNewContext}=await import("node:vm");
  const origin="https://jobly.test",handlers={},writes=[],network=[];
  const cache={match:async()=>undefined,put:async(key)=>{writes.push(key);}};
  const ctx={self:{location:{origin},addEventListener:(n,f)=>{handlers[n]=f;}},URL,Response,Headers,caches:{open:async()=>cache},fetch:async(request)=>{network.push(request);throw Error("synthetic offline");}};
  runInNewContext(await read("public/sw.js"),ctx);
  const dispatch=(path,{method="GET",mode="navigate",headers={}}={})=>{
    let response;
    handlers.fetch({request:{url:new URL(path,origin).href,method,mode,headers:new Headers(headers)},respondWith:p=>{response=p;}});
    return response;
  };
  for(const path of ["/api/profile","/auth/callback","/jobs?code=synthetic","/dashboard?_rsc=synthetic"]) assert.equal(dispatch(path),undefined,path);
  assert.equal(dispatch("/dashboard",{headers:{Authorization:"Bearer synthetic"}}),undefined);
  assert.equal(dispatch("/dashboard",{method:"POST"}),undefined);
  assert.equal(dispatch("https://other.invalid/"),undefined);
  assert.equal(network.length,0);
  const redirect=await dispatch("/dashboard");
  assert.equal(redirect.status,302);assert.equal(redirect.headers.get("location"),origin+"/offline");
  const fallback=await dispatch("/offline");
  assert.equal(fallback.status,503);assert.equal(fallback.headers.get("cache-control"),"no-store");
  assert.equal(writes.length,0);
});

test("B8 offline record validates owner before expiry-based deletion",async()=>{
  const store=await read("lib/offline-store.ts");
  const start=store.indexOf("export async function getOfflineSnapshot("),end=store.indexOf("export async function updateOfflineSnapshot(",start);
  const body=store.slice(start,end);
  assert.match(body,/record\.userId !== resolvedUserId/);
  assert.match(body,/snapshot\.userId !== resolvedUserId/);
  assert.ok(body.indexOf("expectedAuthUserId && snapshot.authUserId !== expectedAuthUserId") < body.indexOf("await clearOfflineData"));
  assert.match(body,/!Number\.isFinite\(expiry\)/);
});
