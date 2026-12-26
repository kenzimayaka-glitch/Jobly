// Isolated routes for Actions. All state is synthetic and specific to one test.
// No runner environment, service keys, database, mailbox or network are consumed.
import { readFileSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { compileFunction } from "node:vm";
import crypto from "node:crypto";
import net from "node:net";
import assert from "node:assert/strict";
import ts from "typescript";
import { createRequire } from "node:module";

const next = createRequire(import.meta.url)("next/server");
const root = fileURLToPath(new URL("../", import.meta.url));
const compiled = new Map();
const ok = (data) => ({ data, error: null });
const failure = () => ({ data: { user: null, session: null }, error: { code: "invalid_credentials" } });
const email = "jobly-ci@example.invalid";

// Resolve aliases the same way as the application. The only imports outside the
// repository are the real Next request/response classes and the listed doubles.
function loader(env, client, intercept) {
  const loaded = new Map();
  const libraries = new Map([
    ["next/server", next], ["@supabase/supabase-js", { createClient: client }],
    ["node:net", net],
    ["node:crypto", {
      randomUUID: crypto.randomUUID, createHmac: crypto.createHmac,
      // Synthetic OAuth transport, never create or require a signing key.
      sign(algorithm, data, key) {
        assert.equal(algorithm, "RSA-SHA256");
        assert.equal(key, "BEGIN PRIVATE KEY (fixture only)");
        return Buffer.from("synthetic-signature");
      }
    }]
  ]);
  function load(path, parent = root) {
    if (libraries.has(path)) return libraries.get(path);
    const base = path.startsWith("@/") ? root : parent;
    const name = path.replace(/^@\//, "");
    const file = resolve(base, name.endsWith(".ts") ? name : name + ".ts");
    assert.ok(file.startsWith(root.endsWith(sep) ? root : root + sep));
    if (loaded.has(file)) return loaded.get(file);
    if (!compiled.has(file)) {
      const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
        fileName: file, compilerOptions: {
          module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true
        }
      });
      compiled.set(file, compileFunction(outputText, ["exports", "require", "process", "fetch"], {filename: file}));
    }
    const exports = {};
    loaded.set(file, exports);
    compiled.get(file)(exports, id => load(id, dirname(file)), { env }, intercept);
    return exports;
  }
  return load;
}

// A small in-memory PostgREST double with real filter, ownership and update semantics.
function query(rows) {
  const filters = [];
  let mode = "read", patch, columns = "*", max = Infinity;
  function execute() {
    let hits = rows.filter(row => filters.every(check => check(row))).slice(0,max);
    if (mode === "insert") {
      rows.push(patch);
      hits = [patch];
    }
    if (mode === "update") for (const hit of hits) Object.assign(hit,patch);
    if (mode === "delete") for (const hit of hits) rows.splice(rows.indexOf(hit),1);
    return hits.map(row => columns === "*" ? structuredClone(row)
      : Object.fromEntries(columns.split(",").map(k => [k, row[k] ?? null])));
  }
  return {
    select(names) { columns = names; return this; },
    limit(n) { max = n; return this; },
    order() { return this; }, // Fixtures contain only one record per recipient.
    eq(key, value) { filters.push(row => row[key] === value); return this; },
    is(key, value) { filters.push(row => (row[key] ?? null) === value); return this; },
    ilike(key, value) { filters.push(row => row[key]?.toLowerCase() === value.toLowerCase()); return this; },
    insert(data) { mode = "insert"; patch = data; return this; },
    update(data) { mode = "update"; patch = data; return this; },
    delete() { mode = "delete"; return this; },
    maybeSingle() { const matches = execute(); assert.ok(matches.length <= 1); return ok(matches[0] ?? null); },
    single() { const matches = execute(); assert.equal(matches.length,1); return ok(matches[0]); },
    then(resolve, reject) { return Promise.resolve().then(() => ok(execute())).then(resolve,reject); }
  };
}

export function fixture() {
  const env = {
    NODE_ENV: "production", VERCEL_ENV: "preview",
    NEXT_PUBLIC_SUPABASE_URL: "https://ofqqrryamslxoqkklraw.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fixture-public", SUPABASE_SERVICE_ROLE_KEY: "fixture-service",
    NEXT_PUBLIC_JOBLY_IDENTITY_V2_ENABLED: "true", JOBLY_RATE_LIMIT_SECRET: "isolated-fixture-only".repeat(2),
    JOBLY_NOTIFICATIONS_ENABLED: "true", JOBLY_NOTIFICATIONS_CRON_SECRET: "fixture-cron",
    JOBLY_FCM_SERVICE_ACCOUNT_JSON: JSON.stringify({
      type: "service_account", project_id: "jobly-276db",
      client_email: "fixture@jobly-276db.iam.gserviceaccount.com", private_key: "BEGIN PRIVATE KEY (fixture only)"
    })
  };
  const tables = {
    User: [], Profile: [], JoblyIdentityAlias: [], UserDeviceSession: [], JoblyNotificationDevice: [],
    JoblyNotificationPreference: [], Notification: [], JoblyPushDelivery: []
  };
  const state = { mailbox: [], sessions: new Map(), claims: [], requests: [], deliveries: [], authUpdates: 0,
    authUser: { id: crypto.randomUUID(), email, app_metadata: {provider:"email"}, identities:[{provider:"email"}], user_metadata: {} } };
  const db = {
    from(name) { assert.ok(Object.hasOwn(tables,name), name); return query(tables[name]); },
    async rpc(name,p) {
      if (name === "consume_jobly_rate_limit") {
        assert.match(p.p_key_hash,/^[0-9a-f]{64}$/);
        return ok({ allowed: !state.limited, retry_after_seconds: 23 });
      }
      if (name === "register_jobly_device_session") {
        const user = tables.User.find(row => row.authUserId === p.p_auth_user_id);
        assert.ok(user);
        const session = tables.UserDeviceSession.find(row => row.authSessionId === p.p_auth_session_id);
        if (!session) tables.UserDeviceSession.push({ authSessionId: p.p_auth_session_id, userId: user.id, revokedAt: null });
        return ok({ allowed: !session?.revokedAt });
      }
      if (name === "jobly_bind_notification_device") {
        const active = tables.UserDeviceSession.some(row => row.authSessionId === p.p_session && row.userId === p.p_user && !row.revokedAt);
        if (active) tables.JoblyNotificationDevice.push({ fid:p.p_fid, userId:p.p_user, sessionId:p.p_session });
        return ok(active);
      }
      if (name === "jobly_patch_notification_preferences") {
        let row = tables.JoblyNotificationPreference.find(row => row.userId === p.p_user);
        if (!row) {
          row = { userId:p.p_user, settings:{} };
          tables.JoblyNotificationPreference.push(row);
        }
        return ok(Object.assign(row.settings,p.p_patch));
      }
      if (name === "jobly_due_notification_reminders") return ok(0);
      if (name === "jobly_claim_match_scans") return ok([]);
      if (name === "jobly_claim_push") {
        const acquired=state.claims.splice(0,p.p_limit).map(claim=>{
          const row=tables.JoblyPushDelivery.find(x=>x.fid===claim.fid && x.notificationId===claim.notificationId);
          assert.equal(row.state,"pending");
          Object.assign(row,{state:"sending",lease:crypto.randomUUID(),attempts:row.attempts+1});
          return {...row};
        });
        return ok(acquired);
      }
      throw Error("Unmodelled RPC " + name);
    }
  };
  function session() {
    const sid = crypto.randomUUID();
    const token = "fixture." + Buffer.from(JSON.stringify({session_id:sid})).toString("base64url") + ".test";
    state.sessions.set(token,state.authUser);
    return { user:state.authUser, session:{ access_token:token, refresh_token:"fixture-refresh-" + sid } };
  }
  function client(url, key, options) {
    assert.equal(url,env.NEXT_PUBLIC_SUPABASE_URL);
    assert.equal(options.auth.persistSession,false);
    if (key === env.SUPABASE_SERVICE_ROLE_KEY) return db;
    assert.equal(key,env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
    let verified;
    return { auth: {
      async signInWithOtp(input) {
        assert.equal(input.email,email);
        assert.equal(input.options.shouldCreateUser,true);
        const now = new Date().toISOString();
        state.authUser.created_at ??= now;
        state.mailbox.push({to:input.email,code:"01234567",callback:input.options.emailRedirectTo});
        return ok({});
      },
      async verifyOtp(input) {
        const mail = state.mailbox.at(-1);
        const kind=state.authUser.email_confirmed_at ? "email" : "signup";
        if (!mail || mail.consumed || input.type !== kind || input.email !== mail.to || input.token !== mail.code)
          return {data:{user:null,session:null},error:{code:"otp_expired"}};
        mail.consumed = true;
        state.authUser.email_confirmed_at ??= new Date().toISOString();
        verified = session();
        return ok(verified);
      },
      async updateUser(input) {
        assert.ok(verified);
        state.authUpdates++;
        state.password = input.password;
        return ok({user:verified.user});
      },
      async signOut({ scope }) { assert.equal(scope,"local"); state.sessions.delete(verified.session.access_token); return ok({}); },
      async getUser(token) { return state.sessions.has(token) ? ok({ user:state.sessions.get(token) }) : failure(); },
      async signInWithPassword(input) {
        if(input.email !== email || !state.password || input.password !== state.password) return failure();
        verified = session();
        return ok(verified);
      }
    }};
  }
  async function intercept(url,init) {
    state.requests.push(url);
    if (/^https:\/\/api\.pwnedpasswords\.com\/range\/[0-9A-F]{5}$/.test(url)) {
      return new Response("0".repeat(35) + ":0\n");
    }
    if (url === "https://oauth2.googleapis.com/token") {
      assert.equal(init.method,"POST");
      assert.equal(init.body.get("grant_type"),"urn:ietf:params:oauth:grant-type:jwt-bearer");
      return Response.json({access_token:"fixture-access"});
    }
    if (url === "https://fcm.googleapis.com/v1/projects/jobly-276db/messages:send") {
      assert.equal(init.method,"POST");
      assert.equal(init.headers.Authorization,"Bearer fixture-access");
      state.deliveries.push(JSON.parse(init.body).message);
      return Response.json({name:"projects/jobly-276db/messages/fixture"});
    }
    throw Error("Unexpected outbound request");
  }
  const load = loader(env,client,intercept);
  async function call(route,method,body,token,expected = 200) {
    const headers = new Headers({"x-vercel-forwarded-for":"192.0.2.10", "user-agent":"Android CI"});
    if (body !== undefined) headers.set("content-type","application/json");
    if (token) headers.set("authorization","Bearer " + token);
    const request = new next.NextRequest("https://ci.example.invalid/api/" + route, {
      method,headers,body:body === undefined ? undefined : JSON.stringify(body)
    });
    const response = await load("app/api/" + route + "/route.ts")[method](request);
    assert.equal(response.status, expected, method + " " + route);
    if (route === "auth/android-signup" || route.startsWith("notifications") || (route === "auth/username/login" && response.ok)) {
      assert.match(response.headers.get("cache-control") || "",/\bno-store\b/);
    }
    return response.json();
  }
  return {tables,state,env,call,email};
}
