import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";

const source = readFileSync("lib/aiGateway.ts", "utf8").replace(/^import .*$/gm, "").replace(/^export /gm, "");
const js = stripTypeScriptTypes(source, { mode: "transform" });
const consent = "2026-12-01T09:00:00Z";
const operations = ["OFFER_INTELLIGENCE", "CV_INTELLIGENCE", "MATCHING", "APPLICATION_COPILOT",
  "APPLICATION_STRATEGY", "LEARNING", "INTERVIEW", "CAREER_COMPANION", "NOTIFICATION"];

function scenario() {
  const f = {
    initial: consent, active: consent, context: true, reads: 0, reservations: 0,
    providerCalls: 0, releases: 0, settled: 0, quota: true, traces: 0,
  };
  const db = {
    from(table) {
      const filters = {};
      let operation = "read";
      return {
        eq(key, value) { filters[key] = value; return this; },
        select() { return this; },
        delete() { operation = "delete"; return this; },
        insert(row) {
          operation = "insert";
          assert.ok(["JiaIntelligenceTrace", "AuditLog"].includes(table));
          assert.equal(row.userId, "owner");
          f.traces++;
          return this;
        },
        update() { operation = "update"; return this; },
        single() { return { data: { id: "trace" } }; },
        maybeSingle() {
          if (table === "User") {
            assert.deepEqual(filters, { id: "owner", authUserId: "auth" });
            return { data: { privacyAcceptedAt: f.active }, error: f.checkFailed };
          }
          assert.equal(table, "AiUsage");
          assert.equal(filters.userId, "owner");
          if (operation === "read") return { data: f.previous ? { id: "usage" } : null };
          assert.equal(operation, "update");
          assert.equal(filters.id, "usage");
          assert.equal(filters.requestHash, f.hash);
          f.settled++;
          return { data: { id: "usage" } };
        },
        // PostgREST resolves INSERTs without select() and the compensating DELETE here.
        then(resolve) {
          if (operation === "insert") return resolve({ error: null });
          assert.equal(operation, "delete");
          assert.equal(table, "AiUsage");
          assert.deepEqual(filters, {
            id: "usage", userId: "owner", requestHash: f.hash, provider: "RESERVED", model: "reservation-v1",
          });
          f.releases++;
          resolve({ error: f.releaseFailed });
        },
      };
    },
    async rpc(name, args) {
      assert.equal(name, "reserve_ai_credit");
      assert.equal(args.p_user_id, "owner");
      f.hash = args.p_request_hash;
      f.reservations++;
      return { data: { allowed: f.quota, usage_id: "usage", remaining_credits: 29 } };
    },
  };
  const api = runInNewContext(js + "\n;runAiGateway", {
    crypto, AbortSignal, JIA_NAME: "J’IA",
    process: { env: { NEXT_PUBLIC_SUPABASE_URL: "https://runtime.invalid", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fixture" } },
    adminClient: () => db, getAuthUser: async () => f.anonymous ? null : { id: "auth" },
    ensureUser: async () => ({ id: "owner", role: "TALENT", privacyAcceptedAt: f.initial }),
    getActivePlanCode: async () => "FREE",
    AI_OPERATION_COST: { CAREER_COMPANION: 1 }, AI_CREDITS_BY_PLAN: { FREE: 30 },
    maybeCreateJiaUpgradeNudge: async () => null,
    buildJiaContext: async () => {
      f.reads++;
      return { context: { memory: [], behavior: { consented: f.context, eventCount: 0 } } };
    },
    fetch: async (url, init) => {
      f.providerCalls++;
      assert.equal(url, "https://runtime.invalid/functions/v1/ai-core");
      assert.equal(init.redirect, "error");
      return Response.json({ ok: true, userId: "auth", provider: "FIXTURE", model: "fixture", output: { text: "test" } });
    },
  });
  f.run = (operation = "CAREER_COMPANION") =>
    api({ headers: new Headers({ authorization: "Bearer fixture" }) }, operation, { consented: true });
  return f;
}

test("J’IA · all nine operations deny missing consent before context access, reservations or external calls", async () => {
  for (const op of operations) {
    const f = scenario();
    f.initial = null;
    const result = await f.run(op);
    assert.equal(result.status, 403);
    assert.equal(result.ok, false);
    assert.deepEqual([f.reads, f.reservations, f.providerCalls, f.traces], [0, 0, 0, 0]);
  }
});

test("J’IA · anonymous and withdrawn consent cannot reach the credit reservation", async () => {
  const f = scenario();
  f.anonymous = true;
  assert.equal((await f.run()).status, 401);
  f.anonymous = false;
  f.context = false;
  assert.equal((await f.run()).status, 403);
  assert.deepEqual([f.reads, f.reservations, f.providerCalls], [1, 0, 0]);
});

test("J’IA · withdrawal, replacement or failed check after reservation releases only this request", async () => {
  for (const [patch, status, releases] of [
    [{ active: null }, 403, 1],
    [{ active: "2026-12-20T09:00:00Z" }, 403, 1],
    [{ checkFailed: true }, 503, 1],
    [{ active: null, releaseFailed: true }, 503, 1],
    [{ active: null, previous: true }, 403, 0],
  ]) {
    const f = Object.assign(scenario(), patch);
    assert.equal((await f.run()).status, status);
    assert.deepEqual([f.reservations, f.providerCalls, f.releases, f.settled, f.traces], [1, 0, releases, 0, 0]);
  }
});

test("J’IA · mocked approved request settles once, exhausted quota never contacts the provider", async () => {
  const f = scenario();
  const result = await f.run();
  assert.equal(result.ok, true);
  assert.equal(result.credits, 1);
  assert.equal(f.traces, 3);
  assert.deepEqual([f.reads, f.reservations, f.providerCalls, f.settled, f.releases], [1, 1, 1, 1, 0]);
  const blocked = scenario();
  blocked.quota = false;
  assert.equal((await blocked.run()).status, 429);
  assert.equal(blocked.providerCalls, 0);
});
