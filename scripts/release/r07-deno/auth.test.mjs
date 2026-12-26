// Start the real Deno handler with its actual Supabase SDK. Only Auth and
// PostgREST are local HTTP fixtures. There is no provider key or production URL.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { before, after, test } from "node:test";
import { setTimeout as pause } from "node:timers/promises";

const edge = "http://127.0.0.1:8000";
const issuer = "jobly-deno-test";
const signingKey = randomBytes(32);
const publicKey = randomUUID();
const service = randomUUID();
const authId = randomUUID();
const account = randomUUID();
const now = () => Math.floor(Date.now() / 1000);
const encode = part => Buffer.from(JSON.stringify(part)).toString("base64url");
function issue(ttl = 300, key = signingKey) {
  const data = encode({ alg: "HS256", typ: "JWT" }) + "." + encode({
    iss: issuer, sub: authId, aud: "authenticated", iat: now(), exp: now() + ttl,
  });
  return data + "." + createHmac("sha256", key).update(data).digest("base64url");
}
function accepted(header) {
  if (!header?.startsWith("Bearer ")) return false;
  const [head, body, sig, extra] = header.slice(7).split(".");
  if (!sig || extra || head !== encode({ alg: "HS256", typ: "JWT" })) return false;
  const actual = Buffer.from(sig, "base64url");
  const expected = createHmac("sha256", signingKey).update(head + "." + body).digest();
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return false;
  const claims = JSON.parse(Buffer.from(body, "base64url").toString());
  return claims.iss === issuer && claims.aud === "authenticated" && claims.sub === authId && claims.exp > now();
}
const session = issue();
let child, usage, consent = true;
let accountReads = 0, usageReads = 0, invalidRequests = 0;
const backend = createServer((req, res) => {
  function reply(status, body) {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  }
  const url = new URL(req.url, "http://127.0.0.1");
  if (req.method === "GET" && url.pathname === "/auth/v1/user" && req.headers.apikey === publicKey) {
    if (!accepted(req.headers.authorization)) return reply(401, { message: "Unauthorized" });
    return reply(200, { id: authId, role: "authenticated", aud: "authenticated", app_metadata: {} });
  }
  if (req.method === "GET" && req.headers.apikey === service && req.headers.authorization === "Bearer " + service) {
    const matches = (key, value) => url.searchParams.get(key) === "eq." + value;
    const single = req.headers.accept?.includes("application/vnd.pgrst.object+json");
    const found = row => reply(200, single ? row : [row]);
    if (url.pathname === "/rest/v1/User" && matches("authUserId", authId)) {
      accountReads++;
      return found({ id: account, role: "TALENT", privacyAcceptedAt: consent ? "2026-01-01T00:00:00Z" : null });
    }
    if (url.pathname === "/rest/v1/AiUsage" && usage && matches("userId", account)) {
      usageReads++;
      if (!matches("id", usage.id) || !matches("operation", usage.operation) || !matches("requestHash", usage.hash)) {
        return reply(200, []);
      }
      return found({ id: usage.id });
    }
  }
  invalidRequests++;
  return reply(403, { message: "Unexpected fixture request" });
});

before(async () => {
  backend.listen(0, "127.0.0.1");
  await once(backend, "listening");
  const port = backend.address().port;
  child = spawn("deno", [
    "run", "--no-config", "--no-lock", "--cached-only", "--no-prompt", "--allow-env",
    "--allow-net=0.0.0.0:8000,127.0.0.1:" + port, "index.ts",
  ], {
    stdio: "ignore",
    env: {
      PATH: process.env.PATH, HOME: process.env.HOME, DENO_DIR: process.env.DENO_DIR,
      DENO_NO_UPDATE_CHECK: "1", SUPABASE_URL: "http://127.0.0.1:" + port,
      SUPABASE_ANON_KEY: publicKey, SUPABASE_SERVICE_ROLE_KEY: service,
    },
  });
  for (let attempt = 0; attempt < 120; attempt++) {
    if (child.exitCode !== null) throw Error("Local Deno server exited before startup");
    const probe = await fetch(edge, { method: "OPTIONS", redirect: "error", signal: AbortSignal.timeout(500) }).catch(() => null);
    if (probe?.ok && await probe.text() === "ok") return;
    await pause(100);
  }
  throw Error("Local Deno server did not start");
});
after(async () => {
  if (child && child.exitCode === null) child.kill("SIGTERM");
  backend.closeAllConnections();
  backend.close();
  assert.equal(invalidRequests, 0);
});

function invoke(operation, token = session, reference = null, input = {}) {
  return fetch(edge, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(5000),
    headers: {
      "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(reference ? { "X-Jobly-AI-Usage": reference } : {}),
    },
    body: JSON.stringify({ operation, input, context: {} }),
  });
}

test("Local Auth rejects missing, expired and unrelated credentials before private reads", async () => {
  for (const token of [null, issue(-30), issue(300, randomBytes(32))]) {
    assert.equal((await invoke("LEARNING", token)).status, 401);
  }
  assert.equal(accountReads, 0);
  assert.equal(usageReads, 0);
});

test("Verified session still requires consent and a matching reservation", async () => {
  consent = false;
  try {
    assert.equal((await invoke("LEARNING", session, randomUUID())).status, 403);
  } finally { consent = true; }
  assert.equal((await invoke("LEARNING")).status, 403);
  assert.equal(accountReads, 2);
  assert.equal(usageReads, 0);
});

for (const op of [
  "OFFER_INTELLIGENCE", "CV_INTELLIGENCE", "MATCHING", "APPLICATION_COPILOT",
  "APPLICATION_STRATEGY", "LEARNING", "INTERVIEW", "CAREER_COMPANION", "NOTIFICATION",
]) {
  test("Deno · " + op + " reads the exact reservation and stays local", async () => {
    const prior = usageReads;
    const hash = createHash("sha256").update(JSON.stringify({ op, input: {}, context: {} })).digest("hex");
    usage = { id: randomUUID(), operation: op, hash };
    assert.equal((await invoke(op, session, usage.id, { changed: true })).status, 403);
    const response = await invoke(op, session, usage.id);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control") || "", /no-store/);
    const result = await response.json();
    assert.equal(result.ok, true);
    assert.equal(result.userId, authId);
    assert.equal(result.provider, "DETERMINISTIC");
    assert.deepEqual(result.attempts, ["DETERMINISTIC"]);
    assert.equal(usageReads, prior + 2);
    assert.ok(![session, service, usage.id].some(value => JSON.stringify(result).includes(value)));
  });
}
