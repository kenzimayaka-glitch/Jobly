import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";

const send = "https://www.googleapis.com/auth/gmail.send";
const read = "https://www.googleapis.com/auth/gmail.readonly";
const email = "qa@example.invalid";
const compile = path => stripTypeScriptTypes(readFileSync(path, "utf8")
  .replace(/^import .*$/gm, "").replace(/^export /gm, "")
  .replaceAll('await import("./supabase")', "primaryFactory")
  .replaceAll('await import("@supabase/supabase-js")', "oauthFactory"), { mode: "transform" });

function oauthFlow() {
  const tab = new Map();
  const f = {
    primary: { user: { id: "auth", email }, access_token: "primary" },
    oauth: { user: { id: "auth" }, provider_token: "fixture" },
    writes: 0, reads: 0, tab,
  };
  const api = runInNewContext(compile("lib/gmailService.ts") +
      "\n;({connectGmail,finishGmailConnection,disconnectGmail})", {
    process: { env: { NEXT_PUBLIC_SUPABASE_URL: "https://fixture.invalid", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fixture" } },
    window: { location: { origin: "https://fixture.invalid" }, localStorage: { removeItem() {} } },
    sessionStorage: {
      getItem: name => tab.get(name) ?? null,
      setItem: (name, value) => tab.set(name, value),
      removeItem: name => tab.delete(name),
    },
    primaryFactory: { getSupabaseClient: () => ({ auth: { getSession: async () => ({ data: { session: f.primary } }) } }) },
    oauthFactory: { createClient: (_, __, { auth }) => {
      f.config = auth;
      return { auth: {
        async signInWithOAuth(options) { f.request = options; return {}; },
        async exchangeCodeForSession() { f.duringExchange?.(); return { data: { session: f.oauth } }; },
      } };
    } },
    fetch: async (path, init) => {
      assert.equal(init.redirect, "error");
      assert.equal(init.cache, "no-store");
      assert.ok(init.headers.Authorization === "Bearer primary");
      if (path === "/api/recruiter/gmail/connect") {
        assert.equal(init.method, "POST");
        assert.equal(init.referrerPolicy, "no-referrer");
        assert.deepEqual(Object.keys(JSON.parse(init.body)).sort(), ["accessToken", "refreshToken"]);
        f.writes++;
        return Response.json({ connected: true });
      }
      assert.equal(path, "/api/recruiter/gmail/status");
      f.reads++;
      return Response.json({ connected: !f.disconnected, email });
    },
  });
  f.start = api.connectGmail;
  f.finish = () => api.finishGmailConnection("fixture-code");
  f.disconnect = api.disconnectGmail;
  return f;
}

test("R07 isolated PKCE requests the two Gmail permissions, persists only verifier, and confirms server status", async () => {
  const f = oauthFlow();
  await f.start();
  assert.equal(f.config.flowType, "pkce");
  assert.equal(f.config.detectSessionInUrl, false);
  assert.equal(f.request.provider, "google");
  assert.equal(f.request.options.scopes, "openid email profile " + read + " " + send);
  assert.equal(f.request.options.queryParams.scope, undefined);
  assert.equal(f.request.options.queryParams.prompt, "consent");
  const key = f.config.storageKey;
  f.config.storage.setItem(key, "must-not-persist");
  assert.equal(f.config.storage.getItem(key), null);
  f.config.storage.setItem(key + "-code-verifier", "test");
  assert.equal(f.config.storage.getItem(key + "-code-verifier"), "test");
  await f.finish();
  await assert.rejects(f.finish());
  assert.deepEqual([f.writes, f.reads], [1, 1]);
});

test("R07 missing token, different owner or session change cancels the browser handoff before registration", async () => {
  for (const mutate of [
    f => { f.oauth.provider_token = null; },
    f => { f.oauth.user.id = "other"; },
    f => { f.primary.user.id = "other"; },
    f => { f.duringExchange = () => { f.primary = { ...f.primary, access_token: "changed" }; }; },
  ]) {
    const f = oauthFlow();
    await f.start();
    mutate(f);
    await assert.rejects(f.finish());
    assert.deepEqual([f.writes, f.reads], [0, 0]);
  }
});

test("R07 unconfirmed connection or disconnection is not acknowledged in the browser", async () => {
  const f = oauthFlow();
  await f.start();
  f.disconnected = true;
  await assert.rejects(f.finish());
  f.disconnected = false;
  await assert.rejects(f.disconnect());
});

for (const audience of ["talent", "recruiter"]) {
  test("R07 " + audience + " private status requires a usable grant and returns no stored credential", async () => {
    const scopes = audience === "recruiter" ? [send, read] : [send];
    const row = {
      scopes, googleEmail: email, encryptedAccessToken: "private-fixture",
      connectedAt: "2026-01-01T01:00:00Z", accessTokenExpiresAt: "2035-01-01T01:00:00Z",
    };
    let failed = false;
    const context = () => ({
      user: { id: "owner" }, authUser: { email },
      supabase: { from() { return {
        select() { return this; },
        eq(key, value) { assert.equal(value, "owner"); return this; },
        maybeSingle() { return { data: row, error: failed ? { message: "private-fixture" } : null }; },
      }; } },
    });
    const get = runInNewContext(compile("app/api/" + audience + "/gmail/status/route.ts") + "\n;GET", {
      candidateContext: context, recruiterContext: context, NextResponse: Response, GMAIL_SCOPE: send,
      hasRecruiterGmailScopes: grants => [send, read].every(scope => grants.includes(scope)),
    });
    async function readStatus(status = 200) {
      const response = await get({});
      assert.equal(response.status, status);
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      assert.equal(response.headers.get("referrer-policy"), "no-referrer");
      const data = await response.json();
      assert.ok(!JSON.stringify(data).includes("private-fixture"));
      return data;
    }
    assert.equal((await readStatus()).connected, true);
    row.scopes = [];
    assert.equal((await readStatus()).connected, false);
    row.scopes = scopes;
    row.accessTokenExpiresAt = "2000-01-01T01:00:00Z";
    assert.equal((await readStatus()).connected, false);
    row.encryptedRefreshToken = "private-fixture";
    assert.equal((await readStatus()).connected, true);
    failed = true;
    await readStatus(500);
  });
}
