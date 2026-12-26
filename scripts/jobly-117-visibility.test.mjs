import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { runInNewContext } from "node:vm";

function load(path, names, bindings = {}) {
  const source = readFileSync(path, "utf8").replace(/^import .*$/gm, "").replace(/^export /gm, "");
  const code = stripTypeScriptTypes(source, { mode: "transform" });
  return runInNewContext(code + "\n;({" + names + "})", { NextResponse: Response, URL, ...bindings });
}

const publication = load("lib/talentPublication.ts", "publicationHeaders,loadInBatches,shareAvailable,stillDiscoverable");
const id = i => "talent-" + String(i).padStart(3, "0");
const context = { params: Promise.resolve({ token: "test-share" }) };
const recruiter = { id: "r", role: "RECRUITER" };
const readAs = (query = "", auth = recruiter) => ({ url: "https://jobly.invalid/?" + query, auth });

// Mimic PostgREST projections and filters. Every query returns a fresh snapshot.
// A hook can run a real consent change between the first and last read.
function fixture(size = 210) {
  const profiles = Array.from({ length: size }, (_, i) => ({
    userId: id(i), firstName: "Name" + i, publicDiscoverable: true,
  }));
  const share = { id: "s", userId: id(0), token: "test-share", jobId: "j", source: "recruiter",
    revokedAt: null, expiresAt: "2099-01-01T00:00:00Z", viewCount: 0 };
  const tables = {
    Profile: profiles, User: profiles.map(p => ({ id: p.userId, displayName: p.firstName })),
    Skill: profiles.map(p => ({ userId: p.userId, name: "Skill-" + p.userId })),
    CVShare: [share], RecruiterJob: [{ id: "j", title: "Test" }],
    RecruiterProfile: [], Experience: [], Subscription: [], PromoRedemption: [], Education: [],
  };
  const state = { share, profiles, onUser: null, failAfterRead: false, userReads: 0, batchSizes: [] };
  const db = { from(table) {
    const predicates = [];
    let patch, fields = "*", start = 0, end = Infinity, single = false, order;
    return {
      select(columns) { fields = columns; return this; },
      eq(k, v) { predicates.push(row => row[k] === v); return this; },
      neq(k, v) { predicates.push(row => row[k] !== v); return this; },
      is(k, v) { return this.eq(k, v); },
      in(k, values) { state.batchSizes.push(values.length); predicates.push(row => values.includes(row[k])); return this; },
      gt(k, value) { predicates.push(row => row[k] > value); return this; },
      lte(k, value) { predicates.push(row => row[k] <= value); return this; },
      range(a, b) { start = a; end = b + 1; return this; },
      limit(n) { end = n; return this; },
      order(k) { order = k; return this; },
      single() { single = true; return this; },
      maybeSingle() { return this.single(); },
      update(data) { patch = data; return this; },
      async execute() {
        if (table === "User" && ++state.userReads === 1) await state.onUser?.();
        if (state.failAfterRead && state.userReads && table === "Profile")
          return { data: null, error: { message: "PRIVATE_DETAIL" } };
        let rows = tables[table].filter(row => predicates.every(p => p(row)));
        if (order) rows.sort((a, b) => String(a[order]).localeCompare(String(b[order])));
        rows = rows.slice(start, end).map(row => {
          if (patch) Object.assign(row, patch);
          if (fields === "*") return { ...row };
          return Object.fromEntries(fields.split(",").map(k => [k, row[k]]));
        });
        return { data: single ? rows[0] ?? null : rows, error: null };
      },
      then(resolve, reject) { return this.execute().then(resolve, reject); },
    };
  }};
  const route = (path, names = "GET") => load("app/api/" + path + "/route.ts", names, {
    ...publication, getAuthUser: async req => req.auth, ensureUser: async (_, auth) => auth,
    adminClient: () => db, enforceApiRateLimit: async () => null, calculateExplainableMatch: () => 90,
  });
  state.list = route("recruiter/talents").GET;
  state.detail = route("recruiter/talents/profile").GET;
  state.discover = route("recruiter/discover/[token]").GET;
  state.cv = route("cv-share/[token]").GET;
  const consent = route("talent/discoverability", "POST").POST;
  state.withdraw = async i => {
    const response = await consent({ auth: { id: id(i) }, json: async () => ({ publicDiscoverable: false }) });
    assert.equal(response.status, 200);
    assert.equal(profiles[i].publicDiscoverable, false);
  };
  return state;
}

async function read(response, status = 200) {
  const result = await response;
  assert.equal(result.status, status);
  assert.match(result.headers.get("cache-control"), /no-store/);
  assert.equal(result.headers.get("referrer-policy"), "no-referrer");
  const body = await result.json();
  if (status !== 200) {
    assert.deepEqual(Object.keys(body), ["message"]);
    assert.doesNotMatch(body.message, /PRIVATE_DETAIL|Name|Skill|talent-/);
  }
  return body;
}

test("J109 J117 five native pages respect consent changes beyond profile 200", async () => {
  const f = fixture();
  const ids = [];
  for (let page = 1; page <= 5; page++) {
    const result = await read(f.list(readAs("nativePage=" + page)));
    assert.deepEqual(result.pagination, { page, hasPrevious: page > 1, hasNext: page < 5 });
    ids.push(...result.talents.map(t => t.userId));
  }
  assert.deepEqual(ids, f.profiles.map(p => p.userId));
  await f.withdraw(205);
  const last = await read(f.list(readAs("nativePage=5")));
  assert.equal(last.count, 9);
  assert.doesNotMatch(JSON.stringify(last), /talent-205|Name205/);
});

test("J109 withdrawal during enrichment suppresses the profile and related rows", async () => {
  const f = fixture();
  f.onUser = () => f.withdraw(207);
  const last = await read(f.list(readAs("nativePage=5")));
  assert.equal(last.count, 9);
  assert.doesNotMatch(JSON.stringify(last), /talent-207|Name207/);
});

test("J109 legacy result still contains 200 records, with bounded PostgREST batches", async () => {
  const f = fixture();
  const result = await read(f.list(readAs()));
  assert.equal(result.count, 200);
  assert.equal(result.talents[199].topSkills[0].name, "Skill-talent-199");
  assert.equal(Math.max(...f.batchSizes), 50);
});

test("J110 consent withdrawn while reading skills produces the same 404 as an initially private profile", async () => {
  const f = fixture();
  f.onUser = () => f.withdraw(202);
  const open = () => f.detail(readAs("userId=" + id(202)));
  const first = await read(open(), 404);
  assert.deepEqual(await read(open(), 404), first);
  assert.equal(f.userReads, 1);
  const other = await read(f.detail(readAs("userId=" + id(203))));
  assert.equal(other.profile.userId, id(203));
  assert.equal(other.skills[0].name, "Skill-talent-203");
});

test("J109 J110 inactive session or wrong role cannot access the directory or details", async () => {
  const f = fixture();
  for (const handler of [f.list, f.detail]) {
    await read(handler(readAs("userId=" + id(3), null)), 401);
    await read(handler(readAs("userId=" + id(3), { id: "t", role: "TALENT" })), 403);
  }
  assert.equal(f.userReads, 0);
});

test("J099 J109 J110 unavailable final consent check returns no profile data", async () => {
  for (const key of ["list", "detail", "discover"]) {
    const f = fixture(5);
    f.failAfterRead = true;
    await read(f[key](readAs("userId=" + id(2)), context), 500);
    assert.ok(f.userReads > 0);
  }
});

test("J099 discovery excludes the CV owner and concurrently withdrawn profiles", async () => {
  const f = fixture();
  f.onUser = () => f.withdraw(1);
  const result = await read(f.discover({}, context));
  assert.deepEqual(result.talents.map(t => t.id), Array.from({ length: 12 }, (_, i) => id(i + 2)));
  assert.equal(Math.max(...f.batchSizes), 50);
});

test("J056 J099 CV share revocation, expiry and rotation during read prevent disclosure or a view", async () => {
  for (const key of ["cv", "discover"]) {
    for (const patch of [{ revokedAt: "2020-01-01" }, { expiresAt: "2020-01-01" }, { token: "new" }]) {
      const f = fixture(5);
      f.onUser = () => Object.assign(f.share, patch);
      await read(f[key]({}, context), 404);
      assert.equal(f.share.viewCount, 0);
      assert.equal(f.userReads, 1);
    }
  }
});

test("J056 a valid CV share counts one view, not an invalid, expired or revoked one", async () => {
  for (const expiresAt of [null, "2099-01-01T00:00:00Z"]) {
    const f = fixture(3);
    f.share.expiresAt = expiresAt;
    const body = await read(f.cv({}, context));
    assert.equal(body.user.displayName, "Name0");
    assert.equal(f.share.viewCount, 1);
  }
  for (const patch of [{ expiresAt: "n/a" }, { revokedAt: "2025-04-02" }, { expiresAt: "2020-01-01" }]) {
    const f = fixture(3);
    Object.assign(f.share, patch);
    await read(f.cv({}, context), 404);
    assert.equal(f.userReads, 0);
    assert.equal(f.share.viewCount, 0);
  }
});

test("J056 link previews have no owner, company or job metadata", () => {
  const page = readFileSync("app/cv/share/[token]/page.tsx", "utf8");
  assert.doesNotMatch(page, /adminClient|candidateNameSnapshot|companyNameSnapshot|jobTitleSnapshot/);
  assert.match(page, /index: false/);
  assert.match(page, /referrer: "no-referrer"/);
});
