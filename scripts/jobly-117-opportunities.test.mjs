import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";

const source = readFileSync("app/api/opportunities/route.ts", "utf8")
  .replace(/^import .*$/gm, "").replace(/^export /gm, "");
const javascript = stripTypeScriptTypes(source, { mode: "transform" });

function fixture() {
  const tables = {
    Profile: [{ userId: "a", targetRoles: ["Technicien"] }, { userId: "b", targetRoles: ["Technicien"] }],
    Experience: [], AuditLog: [],
    Job: [
      { id: "1", title: "Technicien", isActive: true },
      { id: "2", title: "Designer", isActive: true },
      { id: "3", title: "Consultant", isActive: true },
      { id: "4", title: "Offre expirée", isActive: false },
    ],
  };
  const state = { tables, fail: false };
  const db = { from(name) {
    const filters = [], orders = [];
    let single = false, limit = Infinity;
    return {
      select() { return this; },
      eq(key, value) { filters.push(row => row[key] === value); return this; },
      in(key, values) { filters.push(row => values.includes(row[key])); return this; },
      order(key, options) { orders.push([key, options.ascending]); return this; },
      limit(count) { limit = count; return this; },
      maybeSingle() { single = true; return this; },
      async insert(row) {
        assert.equal(name, "AuditLog");
        if (state.fail) return { error: { message: "PRIVATE" } };
        const next = tables.AuditLog.length + 1;
        tables.AuditLog.push({ ...row, id: next, createdAt: next });
        return { error: null };
      },
      then(resolve) {
        if (state.fail && name === "AuditLog") return resolve({ error: { message: "PRIVATE" } });
        const rows = tables[name].filter(row => filters.every(fn => fn(row)));
        for (const [key, ascending] of orders.reverse()) {
          rows.sort((a, b) => ascending ? a[key] - b[key] : b[key] - a[key]);
        }
        resolve({ data: single ? rows[0] ?? null : rows.slice(0, limit), error: null });
      },
    };
  }};
  const { GET, POST } = runInNewContext(javascript + "\n;({GET,POST})", {
    NextResponse: Response, getAuthUser: async req => req.auth,
    ensureUser: async (_, auth) => ({ id: auth.owner }),
    adminClient: () => db, enforceApiRateLimit: async req => req.throttled ? Response.json({}, {status:429}) : null,
  });
  const as = owner => ({ auth: owner ? { id: "auth-" + owner, owner } : null });
  state.read = (owner = "a") => GET(as(owner));
  state.list = async owner => {
    const response = await state.read(owner);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control"), /no-store/);
    return (await response.json()).opportunities;
  };
  state.post = (jobId, feedback, owner = "a", throttled = false) => POST({
    ...as(owner), throttled, json: async () => ({ jobId, feedback, userId: "forged" }),
  });
  return state;
}

test("J082 most recent explicit opinion controls ordering without changing the match score", async () => {
  const f = fixture();
  const original = await f.list();
  assert.deepEqual(original.map(row => row.id), ["1", "2", "3"]);
  const ack = await f.post("3", "INTERESTED");
  assert.deepEqual(await ack.json(), { ok:true, jobId:"3", feedback:"INTERESTED" });
  const reordered = await f.list();
  assert.deepEqual(reordered.map(row => row.id), ["3", "1", "2"]);
  assert.equal(reordered[0].opportunityScore, original[2].opportunityScore);
  assert.equal(reordered[0].matchPercent, original[2].matchPercent);
  await f.post("1", "APPLIED");
  await f.post("3", "NOT_RELEVANT");
  assert.deepEqual((await f.list()).map(row => [row.id, row.feedback]),
    [["2", null], ["1", "APPLIED"], ["3", "NOT_RELEVANT"]]);
});

test("J082 account isolation and unrelated audit records", async () => {
  const f = fixture();
  await f.post("2", "INTERESTED");
  assert.equal(f.tables.AuditLog[0].userId, "a");
  for (const patch of [{entityType:"Event"}, {action:"OTHER"}]) {
    f.tables.AuditLog.push({ ...f.tables.AuditLog[0], entityId:"3", userId:"b", ...patch });
  }
  assert.deepEqual((await f.list("b")).map(row => row.feedback), [null,null,null]);
  assert.equal((await f.list("a"))[0].id, "2");
});

test("J082 inactive, anonymous, malformed and rate-limited opinions do not change ranking", async () => {
  const f = fixture();
  assert.equal((await f.read(null)).status, 401);
  assert.equal((await f.post("1", "INTERESTED", null)).status, 401);
  assert.equal((await f.post("1", "INTERESTED", "a", true)).status, 429);
  assert.equal((await f.post("4", "APPLIED")).status, 404);
  assert.equal((await f.post("unknown", "APPLIED")).status, 404);
  assert.equal((await f.post("1", "OTHER")).status, 400);
  assert.equal((await f.post(null, "INTERESTED")).status, 400);
  assert.equal(f.tables.AuditLog.length, 0);
});

test("J082 an unavailable feedback store cannot acknowledge an opinion or fake a fresh ranking", async () => {
  const f = fixture();
  f.fail = true;
  for (const result of [await f.post("2", "INTERESTED"), await f.read()]) {
    assert.equal(result.status, 500);
    assert.doesNotMatch(await result.text(), /PRIVATE|opportunities|"ok"/);
  }
});
