import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import crypto from "node:crypto";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";

const source = readFileSync("lib/gmailServer.ts", "utf8").replace(/^import .*$/gm, "").replace(/^export /gm, "");
const javascript = stripTypeScriptTypes(source, { mode: "transform" });

function fixture() {
  const state = {
    plan: "PRO", calls: 0, writes: 0, role: "RECRUITER",
    provider: { access_token: "fixture-new", expires_in: 3600 },
  };
  const db = { from(table) {
    assert.equal(table, "RecruiterGmailConnection");
    const where = {};
    let patch;
    return {
      eq(k, v) { where[k] = v; return this; },
      select() { return this; },
      update(body) { patch = body; return this; },
      async maybeSingle() {
        assert.equal(where.recruiterUserId, "owner");
        if (patch && state.failSave) return { error: { message: "PRIVATE_DB" }, data: null };
        if (!state.row || !Object.entries(where).every(([k, v]) => state.row[k] === v))
          return { data: null, error: null };
        if (patch) {
          state.writes++;
          Object.assign(state.row, patch);
        }
        return { data: { ...state.row }, error: null };
      },
    };
  }};
  const api = runInNewContext(javascript + "\n;({getGmailAccessToken,encryptToken,decryptToken})", {
    URLSearchParams, crypto, Buffer,
    process: { env: {
      SUPABASE_SERVICE_ROLE_KEY: crypto.randomUUID(), GOOGLE_CLIENT_ID: "fixture", GOOGLE_CLIENT_SECRET: crypto.randomUUID(),
    } },
    adminClient: () => db,
    getAuthUser: async () => ({ id: "auth" }),
    ensureUser: async () => ({ id: "owner", role: state.role }),
    getActivePlanCode: async () => state.plan,
    fetch: async (url, init) => {
      state.calls++;
      assert.equal(url, "https://oauth2.googleapis.com/token");
      assert.equal(init.redirect, "error");
      assert.equal(init.cache, "no-store");
      assert.equal(init.body.get("refresh_token"), "fixture-renew");
      state.duringRefresh?.();
      return Response.json(state.provider);
    },
  });
  state.row = {
    recruiterUserId: "owner", updatedAt: "2025-10-01T01:00:00Z", connectedAt: "2025-09-11T01:00:00Z",
    accessTokenExpiresAt: "2025-01-01T00:00:00Z",
    encryptedAccessToken: api.encryptToken("fixture-old"), encryptedRefreshToken: api.encryptToken("fixture-renew"),
  };
  state.run = () => api.getGmailAccessToken({});
  state.read = () => api.decryptToken(state.row.encryptedAccessToken);
  return state;
}

test("R07 recruiter refresh persists exactly once on the same connection", async () => {
  const f = fixture();
  assert.equal((await f.run()).token, "fixture-new");
  assert.equal(f.read(), "fixture-new");
  assert.equal((await f.run()).token, "fixture-new");
  assert.equal(f.calls, 1);
  assert.equal(f.writes, 1);
});

test("R07 disconnect while awaiting Google prevents token use", async () => {
  const f = fixture();
  f.duringRefresh = () => { f.row = null; };
  await assert.rejects(f.run(), { status: 409 });
  assert.equal(f.row, null);
  assert.equal(f.writes, 0);
});

test("R07 a replacement account and a concurrent refresh both keep their own credentials", async () => {
  for (const field of ["connectedAt", "updatedAt"]) {
    const f = fixture();
    f.duringRefresh = () => { f.row[field] = "2025-12-01T00:00:00Z"; };
    await assert.rejects(f.run(), { status: 409 });
    assert.equal(f.read(), "fixture-old");
    assert.equal(f.writes, 0);
  }
});

test("R07 neither an invalid provider response nor a failed update returns a token", async () => {
  for (const provider of [{}, {access_token: "bad", expires_in: 0}, {access_token: "bad", expires_in: "invalid"}]) {
    const f = fixture();
    f.provider = provider;
    await assert.rejects(f.run(), { status: 502 });
    assert.equal(f.writes, 0);
  }
  const f = fixture();
  f.failSave = true;
  await assert.rejects(f.run(), error => error.status === 503 && !error.message.includes("PRIVATE_DB"));
  assert.equal(f.read(), "fixture-old");
});

test("R07 wrong workspace, plan or absent revision stops before provider contact", async () => {
  for (const field of ["role", "plan", "updatedAt", "connectedAt"]) {
    const f = fixture();
    if (field === "role") f.role = "TALENT";
    else if (field === "plan") f.plan = "FREE";
    else f.row[field] = null;
    await assert.rejects(f.run(), { status: field.endsWith("At") ? 409 : 403 });
    assert.equal(f.calls, 0);
    assert.equal(f.writes, 0);
  }
});
